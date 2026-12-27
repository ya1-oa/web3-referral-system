// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ISubscriptionNFT is IERC721 {
    function mint(address to) external returns (uint256);
    function renewSubscription(uint256 tokenId, address user) external returns (uint256);
    function timeUntilExpired(uint256 tokenId) external view returns (uint256);
    function subscriptionDuration() external view returns (uint256);
    function setSubscriptionDuration(uint256 duration) external;
}

interface IReferralStorage {
    struct User {
        address referrer;
        uint256 referralCount;
        uint256 totalRewards;
        bool isRegistered;
        bool isSubscribed;
        uint256 tokenID;
    }

    function setUser(address userAddress, User memory user) external;
    function getUser(address userAddress) external view returns (User memory);
    function addReferral(address referrer, address referee) external;
    function getReferralCount(address referrer) external view returns (uint256);
    function getReferralsPage(address referrer, uint256 offset, uint256 limit) external view returns (address[] memory);
    function transferOwnership(address newOwner) external;
}

/// Takes membership payments and pays the people who brought each member in.
/// Every reward comes out of the payment that caused it, so there is no pool to fund or run dry,
/// and withdrawing profit can never leave a referrer unpaid.
contract Referral is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint256 public constant BASIS_POINTS = 10_000;
    uint256 public constant MAX_PAGE = 500;

    IERC20 public rewardToken;
    ISubscriptionNFT public subscriptionNFT;
    IReferralStorage public referralStorage;

    uint256[3] public referralRewards = [500, 300, 100]; // 5%, 3%, 1%
    uint256 public registrationAmount = 100 * 10 ** 18;
    uint256 public subscriptionAmount = 50 * 10 ** 18;

    address public payout;
    bool public storageConnected = false;
    mapping(address => bool) public isKeeper; // renewal bots approved by the owner

    struct ReferralInfo {
        address addr;
        uint256 level;
        uint256 rewardsEarned; // what one registration at this level pays at today's price and rate
    }

    event UserRegistered(address indexed user, address indexed referrer);
    event ReferralRewardPaid(address indexed user, address indexed referrer, uint256 amount, uint256 level);
    event SubscriptionRenewed(address indexed user, uint256 indexed tokenId, uint256 expiryTime);
    event Payout(address payout, uint256 balance);
    event ReferralStorageConnected(address storageContract);
    event ReferralStorageMigrated(address indexed storageContract, address indexed newOwner);
    event KeeperUpdated(address indexed keeper, bool allowed);
    event RewardsUpdated(uint256[3] rewards);
    event PricesUpdated(uint256 registrationAmount, uint256 subscriptionAmount);
    event PayoutAddressUpdated(address indexed payout);

    modifier connected() {
        require(storageConnected, "Storage not connected");
        _;
    }

    constructor(address _rewardToken, address _subscriptionNFT) Ownable(msg.sender) {
        rewardToken = IERC20(_rewardToken);
        subscriptionNFT = ISubscriptionNFT(_subscriptionNFT);
    }

    // ---------------------------------------------------------------- members

    function register(address referrer) external nonReentrant connected {
        require(!referralStorage.getUser(msg.sender).isRegistered, "Already registered");
        require(referrer != msg.sender, "Cannot refer yourself");

        _collect(msg.sender, registrationAmount);

        referralStorage.setUser(msg.sender, IReferralStorage.User({
            referrer: referrer,
            referralCount: 0,
            totalRewards: 0,
            isRegistered: true,
            isSubscribed: true,
            tokenID: subscriptionNFT.mint(msg.sender)
        }));

        if (referrer != address(0)) {
            IReferralStorage.User memory r = referralStorage.getUser(referrer);
            require(r.isRegistered, "Referrer is not a member");
            r.referralCount++;
            referralStorage.setUser(referrer, r);
            referralStorage.addReferral(referrer, msg.sender);
            _payRewards(msg.sender, referrer, registrationAmount);
        }

        emit UserRegistered(msg.sender, referrer);
    }

    function subscribe(address user) external nonReentrant connected {
        IReferralStorage.User memory userData = referralStorage.getUser(user);
        require(userData.isRegistered, "User is not registered");
        uint256 tokenId = userData.tokenID;

        // Members can renew any time. Keepers can renew only once the membership has expired,
        // so a pre-approved member can never be charged twice for the same period.
        if (msg.sender != user) {
            require(isKeeper[msg.sender], "Not authorized to renew");
            require(subscriptionNFT.timeUntilExpired(tokenId) == 0, "Subscription still active");
        }

        _collect(user, subscriptionAmount);
        uint256 expiry = subscriptionNFT.renewSubscription(tokenId, user);

        if (!userData.isSubscribed) {
            userData.isSubscribed = true;
            referralStorage.setUser(user, userData);
        }
        _payRewards(user, userData.referrer, subscriptionAmount);
        emit SubscriptionRenewed(user, tokenId, expiry);
    }

    // ---------------------------------------------------------------- owner

    function setReferralStorage(address _referralStorage) external onlyOwner {
        require(_referralStorage != address(0), "Invalid storage address");
        referralStorage = IReferralStorage(_referralStorage);
        storageConnected = true;
        emit ReferralStorageConnected(_referralStorage);
    }

    /// Hands the storage contract to a new Referral version. This contract stops working afterwards.
    function migrateStorage(address newReferral) external onlyOwner connected {
        require(newReferral.code.length > 0, "New owner is not a contract");
        storageConnected = false;
        emit ReferralStorageMigrated(address(referralStorage), newReferral);
        referralStorage.transferOwnership(newReferral);
    }

    function setKeeper(address keeper, bool allowed) external onlyOwner {
        isKeeper[keeper] = allowed;
        emit KeeperUpdated(keeper, allowed);
    }

    /// Rates are in basis points: 500 is 5%. Together they can never exceed the payment they come from.
    function updateReferralRewards(uint256[3] memory _newRewards) external onlyOwner {
        require(_newRewards[0] + _newRewards[1] + _newRewards[2] <= BASIS_POINTS, "Rewards exceed the payment");
        referralRewards = _newRewards;
        emit RewardsUpdated(_newRewards);
    }

    function updateRegistrationAmount(uint256 _newAmount) external onlyOwner {
        registrationAmount = _newAmount;
        emit PricesUpdated(registrationAmount, subscriptionAmount);
    }

    function updateSubscriptionAmount(uint256 _newAmount) external onlyOwner {
        subscriptionAmount = _newAmount;
        emit PricesUpdated(registrationAmount, subscriptionAmount);
    }

    /// Sets the length on the membership itself, which is the only place it is kept.
    function updateSubscriptionDuration(uint256 duration) external onlyOwner {
        subscriptionNFT.setSubscriptionDuration(duration);
    }

    function updatePayout(address payoutAddress) external onlyOwner {
        payout = payoutAddress;
        emit PayoutAddressUpdated(payoutAddress);
    }

    function payoutProfit() external onlyOwner nonReentrant {
        require(payout != address(0), "Payout address not set");
        uint256 balance = rewardToken.balanceOf(address(this));
        require(balance > 0, "No balance to payout");
        rewardToken.safeTransfer(payout, balance);
        emit Payout(payout, balance);
    }

    // ---------------------------------------------------------------- reading

    function subscriptionDuration() external view returns (uint256) {
        return subscriptionNFT.subscriptionDuration();
    }

    function checkSubscriptionStatus(address user) public view returns (bool) {
        if (!storageConnected) return false;
        return _isLive(referralStorage.getUser(user).tokenID);
    }

    function getUserStats(address user) external view connected returns (
        address referrer,
        uint256 referralCount,
        uint256 totalRewards,
        bool isRegistered,
        bool isSubscribed,
        uint256 tokenID
    ) {
        IReferralStorage.User memory u = _live(user);
        return (u.referrer, u.referralCount, u.totalRewards, u.isRegistered, u.isSubscribed, u.tokenID);
    }

    function batchGetUserStats(address[] calldata userAddresses)
        external
        view
        connected
        returns (IReferralStorage.User[] memory userStats)
    {
        userStats = new IReferralStorage.User[](userAddresses.length);
        for (uint256 i = 0; i < userAddresses.length; i++) {
            userStats[i] = _live(userAddresses[i]);
        }
    }

    function getUserReferrals(address user) external view returns (IReferralStorage.User[] memory) {
        return getUserReferralsPage(user, 0, type(uint256).max);
    }

    function getUserReferralsPage(address user, uint256 offset, uint256 limit)
        public
        view
        connected
        returns (IReferralStorage.User[] memory page)
    {
        address[] memory addrs = referralStorage.getReferralsPage(user, offset, limit);
        page = new IReferralStorage.User[](addrs.length);
        for (uint256 i = 0; i < addrs.length; i++) {
            page[i] = _live(addrs[i]);
        }
    }

    /// Everyone up to three steps below `user`, each person followed by the people they invited.
    function getReferralTree(address user) external view returns (ReferralInfo[] memory tree) {
        tree = new ReferralInfo[](getReferralTreeSize(user));
        _walk(user, 0, 0, 0, tree);
    }

    /// The same list in pieces, for networks too large to read in one call. The work depends on how far
    /// in the page is, not on how large the network is. Returns up to 500 rows, and none past the end.
    function getReferralTreePage(address user, uint256 offset, uint256 limit)
        external
        view
        connected
        returns (ReferralInfo[] memory page)
    {
        page = new ReferralInfo[](limit < MAX_PAGE ? limit : MAX_PAGE);
        uint256 reached = _walk(user, 0, 0, offset, page);
        uint256 found = reached > offset ? reached - offset : 0;
        // Shorten the array to the rows that were filled. `found` is never above its length.
        assembly ("memory-safe") {
            mstore(page, found)
        }
    }

    function getReferralTreeSize(address user) public view connected returns (uint256) {
        return _count(user, 0);
    }

    // ---------------------------------------------------------------- inside

    function _collect(address from, uint256 amount) private {
        uint256 before = rewardToken.balanceOf(address(this));
        rewardToken.safeTransferFrom(from, address(this), amount);
        require(rewardToken.balanceOf(address(this)) - before == amount, "Token takes a fee");
    }

    /// Pays up to three people, using whether their membership is live at this moment.
    /// Someone whose membership has ended is skipped, and the next person still gets their own share.
    function _payRewards(address user, address referrer, uint256 amount) private {
        for (uint256 i = 0; i < referralRewards.length && referrer != address(0); i++) {
            IReferralStorage.User memory r = referralStorage.getUser(referrer);
            uint256 reward = (amount * referralRewards[i]) / BASIS_POINTS;
            if (reward > 0 && _isLive(r.tokenID)) {
                r.totalRewards += reward;
                referralStorage.setUser(referrer, r);
                rewardToken.safeTransfer(referrer, reward);
                emit ReferralRewardPaid(user, referrer, reward, i + 1);
            }
            referrer = r.referrer;
        }
    }

    function _isLive(uint256 tokenId) private view returns (bool) {
        return subscriptionNFT.timeUntilExpired(tokenId) > 0;
    }

    function _live(address user) private view returns (IReferralStorage.User memory u) {
        u = referralStorage.getUser(user);
        u.isSubscribed = _isLive(u.tokenID);
    }

    function _count(address user, uint256 depth) private view returns (uint256 n) {
        n = referralStorage.getReferralCount(user);
        if (depth + 1 == referralRewards.length || n == 0) return n;
        address[] memory below = referralStorage.getReferralsPage(user, 0, n);
        for (uint256 i = 0; i < below.length; i++) {
            n += _count(below[i], depth + 1);
        }
    }

    /// Fills `page` with places offset, offset + 1, … of the full list. `at` is the place reached so far.
    /// Every person takes at least one place, so it never loads more of them than the places still open.
    function _walk(address user, uint256 depth, uint256 at, uint256 offset, ReferralInfo[] memory page)
        private
        view
        returns (uint256)
    {
        uint256 end = offset + page.length;
        bool deepest = depth + 1 == referralRewards.length;
        uint256 skip;
        if (deepest && at < offset) {
            // Nobody below this level is shown, so people before the page can be counted instead of read.
            uint256 count = referralStorage.getReferralCount(user);
            skip = count < offset - at ? count : offset - at;
            at += skip;
            if (skip == count) return at;
        }

        address[] memory below = referralStorage.getReferralsPage(user, skip, end - at);
        uint256 reward = (registrationAmount * referralRewards[depth]) / BASIS_POINTS;
        for (uint256 i = 0; i < below.length && at < end; i++) {
            if (at >= offset) page[at - offset] = ReferralInfo(below[i], depth + 1, reward);
            at++;
            if (!deepest) at = _walk(below[i], depth + 1, at, offset, page);
        }
        return at;
    }
}
