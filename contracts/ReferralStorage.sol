// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/// Members and who invited them. Only the owner, the current Referral contract, can write.
contract ReferralStorage is Ownable {
    struct User {
        address referrer;
        uint256 referralCount;
        uint256 totalRewards;
        bool isRegistered;
        bool isSubscribed; // set on payment; whether a membership is live now comes from SubscriptionNFT
        uint256 tokenID;
    }

    mapping(address => User) public users;
    mapping(address => address[]) public referrals;

    constructor() Ownable(msg.sender) {}

    function setUser(address userAddress, User memory user) external onlyOwner {
        users[userAddress] = user;
    }

    function addReferral(address referrer, address referee) external onlyOwner {
        referrals[referrer].push(referee);
    }

    function getUser(address userAddress) external view returns (User memory) {
        return users[userAddress];
    }

    function getReferrals(address referrer) external view returns (address[] memory) {
        return referrals[referrer];
    }

    function getReferralCount(address referrer) external view returns (uint256) {
        return referrals[referrer].length;
    }

    /// Up to `limit` people invited by `referrer`, oldest first. Past the end it returns fewer, then none.
    function getReferralsPage(address referrer, uint256 offset, uint256 limit)
        external
        view
        returns (address[] memory page)
    {
        address[] storage all = referrals[referrer];
        if (offset >= all.length) return page;
        uint256 left = all.length - offset;
        page = new address[](limit < left ? limit : left);
        for (uint256 i = 0; i < page.length; i++) {
            page[i] = all[offset + i];
        }
    }
}
