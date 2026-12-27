// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// A membership card with an end date. It belongs to one wallet and cannot be sold or moved.
/// The length of a membership lives here and nowhere else.
contract SubscriptionNFT is ERC721, Ownable {
    uint256 private _tokenIdCounter;
    address public referralContract;

    /// How long one payment lasts. Changing it affects payments from now on, not time already bought.
    uint256 public subscriptionDuration = 30 days;

    /// When each membership ends, in unix seconds.
    mapping(uint256 => uint256) public expiresAt;

    string private activeBaseURI;
    string private inactiveBaseURI;

    event NFTMinted(uint256 indexed tokenId, address indexed to, uint256 expirationTime);
    event NFTRenewed(uint256 indexed tokenId, uint256 newExpirationTime);
    event SubscriptionDurationUpdated(uint256 duration);
    event ReferralContractUpdated(address indexed referralContract);

    error NotTransferable();

    modifier onlyReferral() {
        require(msg.sender == referralContract, "Only referral contract");
        _;
    }

    constructor(address initialOwner) ERC721("SubsNFT", "SUB") Ownable(initialOwner) {}

    function setReferralContract(address _referralContract) external onlyOwner {
        referralContract = _referralContract;
        emit ReferralContractUpdated(_referralContract);
    }

    function setSubscriptionDuration(uint256 duration) external {
        require(msg.sender == referralContract || msg.sender == owner(), "Not authorized");
        require(duration > 0, "Duration is zero");
        subscriptionDuration = duration;
        emit SubscriptionDurationUpdated(duration);
    }

    function mint(address to) external onlyReferral returns (uint256 tokenId) {
        tokenId = ++_tokenIdCounter;
        _mint(to, tokenId);
        expiresAt[tokenId] = block.timestamp + subscriptionDuration;
        emit NFTMinted(tokenId, to, expiresAt[tokenId]);
    }

    /// Paying early adds time to what is left. Paying late starts again from today.
    function renewSubscription(uint256 tokenId, address user) external onlyReferral returns (uint256 newExpiry) {
        require(ownerOf(tokenId) == user, "Not the NFT owner");
        uint256 end = expiresAt[tokenId];
        newExpiry = (end > block.timestamp ? end : block.timestamp) + subscriptionDuration;
        expiresAt[tokenId] = newExpiry;
        emit NFTRenewed(tokenId, newExpiry);
    }

    /// Seconds left, or 0 when it has ended or was never minted.
    function timeUntilExpired(uint256 tokenId) external view returns (uint256) {
        uint256 end = expiresAt[tokenId];
        return end > block.timestamp ? end - block.timestamp : 0;
    }

    function isActive(uint256 tokenId) public view returns (bool) {
        _requireOwned(tokenId);
        return expiresAt[tokenId] > block.timestamp;
    }

    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        return isActive(tokenId) ? activeBaseURI : inactiveBaseURI;
    }

    function setActiveBaseURI(string memory _newBaseURI) public onlyOwner {
        activeBaseURI = _newBaseURI;
    }

    function setExpiredBaseURI(string memory _newBaseURI) public onlyOwner {
        inactiveBaseURI = _newBaseURI;
    }

    function _update(address to, uint256 tokenId, address auth) internal override returns (address from) {
        from = super._update(to, tokenId, auth);
        if (from != address(0) && to != address(0)) revert NotTransferable();
    }
}
