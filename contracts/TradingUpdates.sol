// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";

/// Trade posts that nobody can edit or delete later. Admins choose the editors, and editors write.
contract TradingUpdates is AccessControl {
    enum UpdateType { BUY, SELL, UPDATE }

    struct TradingPost {
        uint256 id;
        UpdateType updateType;
        string title;
        string description;
        uint256 timestamp;
        string asset;
        uint256 price; // price * 10^18
        int256 change; // change * 10^18
        bool isPositive;
        address author;
    }

    bytes32 public constant EDITOR_ROLE = keccak256("EDITOR_ROLE");
    uint256 public constant MAX_PAGE = 100;

    TradingPost[] private _posts; // post `id` is at index id - 1
    mapping(string => uint256[]) private _byAsset;
    mapping(uint256 => uint256[]) private _byDay;

    event PostCreated(uint256 indexed postId, address indexed author, string asset);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(EDITOR_ROLE, msg.sender);
    }

    function createPost(
        UpdateType updateType,
        string memory title,
        string memory description,
        string memory asset,
        uint256 price,
        int256 change,
        bool isPositive
    ) external onlyRole(EDITOR_ROLE) returns (uint256 postId) {
        postId = _posts.length + 1;
        _posts.push(TradingPost({
            id: postId,
            updateType: updateType,
            title: title,
            description: description,
            timestamp: block.timestamp,
            asset: asset,
            price: price,
            change: change,
            isPositive: isPositive,
            author: msg.sender
        }));
        _byAsset[asset].push(postId);
        _byDay[block.timestamp / 1 days].push(postId);
        emit PostCreated(postId, msg.sender, asset);
    }

    function getPost(uint256 postId) external view returns (TradingPost memory) {
        require(postId > 0 && postId <= _posts.length, "Post does not exist");
        return _posts[postId - 1];
    }

    function postCount() external view returns (uint256) {
        return _posts.length;
    }

    function assetPostCount(string memory asset) external view returns (uint256) {
        return _byAsset[asset].length;
    }

    /// Every page below is newest first, and only as long as the posts that exist.
    function getLatestPosts(uint256 limit, uint256 offset) external view returns (TradingPost[] memory page) {
        uint256 size = _pageSize(_posts.length, limit, offset);
        page = new TradingPost[](size);
        for (uint256 i = 0; i < size; i++) {
            page[i] = _posts[_posts.length - 1 - offset - i];
        }
    }

    function getPostsByAsset(string memory asset, uint256 limit, uint256 offset)
        external
        view
        returns (TradingPost[] memory)
    {
        return _page(_byAsset[asset], limit, offset);
    }

    /// `day` is the unix time divided by 86400.
    function getPostsByDay(uint256 day, uint256 limit, uint256 offset) external view returns (TradingPost[] memory) {
        return _page(_byDay[day], limit, offset);
    }

    function _page(uint256[] storage ids, uint256 limit, uint256 offset)
        private
        view
        returns (TradingPost[] memory page)
    {
        uint256 size = _pageSize(ids.length, limit, offset);
        page = new TradingPost[](size);
        for (uint256 i = 0; i < size; i++) {
            page[i] = _posts[ids[ids.length - 1 - offset - i] - 1];
        }
    }

    function _pageSize(uint256 total, uint256 limit, uint256 offset) private pure returns (uint256) {
        require(limit <= MAX_PAGE, "Max 100 posts per query");
        if (offset >= total) return 0;
        uint256 left = total - offset;
        return limit < left ? limit : left;
    }
}
