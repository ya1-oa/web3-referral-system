const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

describe("Trading updates", function () {
  async function posted() {
    const [admin, editor, reader] = await ethers.getSigners();
    const updates = await ethers.deployContract("TradingUpdates");
    const post = (asset, title, by = admin) => updates.connect(by).createPost(0, title, "", asset, 1, 0, true);
    for (const [a, t] of [["BTC", "1"], ["ETH", "2"], ["BTC", "3"], ["SOL", "4"], ["BTC", "5"]]) await post(a, t);
    return { admin, editor, reader, updates, post };
  }
  const titles = (rows) => rows.map((x) => x.title);

  it("keeps every post for an asset", async function () {
    const { updates } = await loadFixture(posted);
    expect(await updates.assetPostCount("BTC")).to.equal(3);
    expect(titles(await updates.getPostsByAsset("BTC", 10, 0))).to.deep.equal(["5", "3", "1"]);
    expect(titles(await updates.getPostsByAsset("ETH", 10, 0))).to.deep.equal(["2"]);
    expect(await updates.getPostsByAsset("DOGE", 10, 0)).to.deep.equal([]);
  });

  it("returns pages with no blank rows, newest first, and nothing past the end", async function () {
    const { updates } = await loadFixture(posted);
    expect(titles(await updates.getLatestPosts(2, 0))).to.deep.equal(["5", "4"]);
    expect(titles(await updates.getLatestPosts(100, 3))).to.deep.equal(["2", "1"]);
    expect(await updates.getLatestPosts(10, 5)).to.deep.equal([]);
    expect(await updates.getLatestPosts(10, 500)).to.deep.equal([]);
    expect(titles(await updates.getPostsByAsset("BTC", 1, 1))).to.deep.equal(["3"]);
    await expect(updates.getLatestPosts(101, 0)).to.be.revertedWith("Max 100 posts per query");
  });

  it("costs the same to post however busy the day is", async function () {
    const { updates, post } = await loadFixture(posted);
    const gas = async () => (await (await post("BTC", "x")).wait()).gasUsed;
    const first = await gas();
    for (let i = 0; i < 40; i++) await post("BTC", "x");
    expect(await gas()).to.equal(first);
  });

  it("finds the posts of one day", async function () {
    const { updates, post } = await loadFixture(posted);
    await time.increase(3 * 86400);
    await post("ETH", "later");
    const day = Math.floor((await time.latest()) / 86400);
    expect(titles(await updates.getPostsByDay(day, 10, 0))).to.deep.equal(["later"]);
    expect(await updates.getPostsByDay(day - 1, 10, 0)).to.deep.equal([]);
  });

  it("lets admins choose editors, and only editors post", async function () {
    const { admin, editor, reader, updates, post } = await loadFixture(posted);
    const EDITOR = await updates.EDITOR_ROLE();
    await expect(post("BTC", "no", editor)).to.be.revertedWithCustomError(updates, "AccessControlUnauthorizedAccount");
    await updates.grantRole(EDITOR, editor.address);
    await post("BTC", "yes", editor);
    await expect(updates.connect(editor).grantRole(EDITOR, reader.address))
      .to.be.revertedWithCustomError(updates, "AccessControlUnauthorizedAccount");
    await updates.connect(admin).revokeRole(EDITOR, editor.address);
    await expect(post("BTC", "again", editor)).to.be.revertedWithCustomError(updates, "AccessControlUnauthorizedAccount");
    await expect(updates.getPost(99)).to.be.revertedWith("Post does not exist");
  });
});
