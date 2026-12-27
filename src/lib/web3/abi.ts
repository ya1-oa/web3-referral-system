import { parseAbi } from 'viem';

export const contractABI = parseAbi([
  'struct User { address referrer; uint256 referralCount; uint256 totalRewards; bool isRegistered; bool isSubscribed; uint256 tokenID; }',
  'struct ReferralInfo { address addr; uint256 level; uint256 rewardsEarned; }',
  'event UserRegistered(address indexed user, address indexed referrer)',
  'event SubscriptionRenewed(address indexed user, uint256 indexed tokenId, uint256 expiryTime)',
  'function registrationAmount() view returns (uint256)',
  'function subscriptionAmount() view returns (uint256)',
  'function getUserStats(address user) view returns (address referrer, uint256 referralCount, uint256 totalRewards, bool isRegistered, bool isSubscribed, uint256 tokenID)',
  'function batchGetUserStats(address[] userAddresses) view returns (User[])',
  'function getReferralTree(address user) view returns (ReferralInfo[])',
  'function getReferralTreePage(address user, uint256 offset, uint256 limit) view returns (ReferralInfo[])',
  'function register(address referrer)',
  'function subscribe(address user)',
]);

export const tokenABI = parseAbi([
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 value) returns (bool)',
]);

export const nftABI = parseAbi([
  'function timeUntilExpired(uint256 tokenId) view returns (uint256)',
  'function tokenURI(uint256 tokenId) view returns (string)',
]);

export const updatesABI = parseAbi([
  'struct TradingPost { uint256 id; uint8 updateType; string title; string description; uint256 timestamp; string asset; uint256 price; int256 change; bool isPositive; address author; }',
  'function getLatestPosts(uint256 limit, uint256 offset) view returns (TradingPost[])',
]);
