const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const REF = (n) => ethers.parseEther(String(n));
const NONE = ethers.ZeroAddress;
const PERIOD = 3 * 60; // SUB_DURATION in SubscriptionNFT.sol

describe("Trading Lab memberships", function () {
  async function deploy() {
    const [owner, alice, bob, carol, dave, keeper, stranger] = await ethers.getSigners();
    const token = await ethers.deployContract("ReferralToken");
    const nft = await ethers.deployContract("SubscriptionNFT", [owner.address]);
    const store = await ethers.deployContract("ReferralStorage");
    const referral = await ethers.deployContract("Referral", [token.target, nft.target]);
    await nft.setReferralContract(referral.target);
    await referral.setReferralStorage(store.target);
    await store.transferOwnership(referral.target);
    for (const m of [alice, bob, carol, dave]) {
      await token.transfer(m.address, REF(1000));
      await token.connect(m).approve(referral.target, ethers.MaxUint256);
    }
    return { owner, alice, bob, carol, dave, keeper, stranger, token, nft, store, referral };
  }

  async function withMember() {
    const c = await deploy();
    await c.referral.connect(c.alice).register(NONE);
    return c;
  }

  describe("Registration and expiry", function () {
    it("charges 100 REF and mints an active membership NFT", async function () {
      const { referral, token, nft, alice } = await loadFixture(deploy);
      await expect(referral.connect(alice).register(NONE))
        .to.changeTokenBalances(token, [alice, referral], [-REF(100), REF(100)]);
      expect(await nft.ownerOf(1)).to.equal(alice.address);
      expect(await nft.isActive(1)).to.equal(true);
    });

    it("fails if storage was never handed to Referral", async function () {
      const { token, nft, alice } = await loadFixture(deploy);
      const store = await ethers.deployContract("ReferralStorage");
      const referral = await ethers.deployContract("Referral", [token.target, nft.target]);
      await nft.setReferralContract(referral.target);
      await referral.setReferralStorage(store.target);
      await token.connect(alice).approve(referral.target, REF(100));
      await expect(referral.connect(alice).register(NONE))
        .to.be.revertedWithCustomError(store, "OwnableUnauthorizedAccount").withArgs(referral.target);
    });

    it("expires on its own and switches artwork", async function () {
      const { referral, nft, alice } = await loadFixture(withMember);
      await nft.setActiveBaseURI("active");
      await nft.setExpiredBaseURI("expired");
      expect(await nft.tokenURI(1)).to.equal("active");
      await time.increase(PERIOD);
      expect(await referral.checkSubscriptionStatus(alice.address)).to.equal(false);
      expect(await nft.tokenURI(1)).to.equal("expired");
    });
  });

  describe("Renewal", function () {
    it("lets a member renew an expired membership for 50 REF", async function () {
      const { referral, token, nft, alice } = await loadFixture(withMember);
      await time.increase(PERIOD);
      await expect(referral.connect(alice).subscribe(alice.address))
        .to.changeTokenBalances(token, [alice, referral], [-REF(50), REF(50)]);
      expect(await nft.isActive(1)).to.equal(true);
      expect(await nft.timeUntilExpired(1)).to.equal(PERIOD);
    });

    it("stops a stranger from renewing for a member", async function () {
      const { referral, alice, stranger } = await loadFixture(withMember);
      await time.increase(PERIOD);
      await expect(referral.connect(stranger).subscribe(alice.address))
        .to.be.revertedWith("Not authorized to renew");
    });

    it("lets an approved keeper renew once per period, and only after expiry", async function () {
      const { referral, token, alice, keeper } = await loadFixture(withMember);
      await referral.setKeeper(keeper.address, true);
      await expect(referral.connect(keeper).subscribe(alice.address))
        .to.be.revertedWith("Subscription still active");
      await time.increase(PERIOD);
      await expect(referral.connect(keeper).subscribe(alice.address))
        .to.changeTokenBalance(token, alice, -REF(50));
      await expect(referral.connect(keeper).subscribe(alice.address))
        .to.be.revertedWith("Subscription still active");
    });

    it("blocks a keeper after removal, and only the owner can add one", async function () {
      const { referral, alice, keeper, stranger } = await loadFixture(withMember);
      await referral.setKeeper(keeper.address, true);
      await referral.setKeeper(keeper.address, false);
      await time.increase(PERIOD);
      await expect(referral.connect(keeper).subscribe(alice.address))
        .to.be.revertedWith("Not authorized to renew");
      await expect(referral.connect(stranger).setKeeper(stranger.address, true))
        .to.be.revertedWithCustomError(referral, "OwnableUnauthorizedAccount");
    });
  });

  describe("Referral rewards", function () {
    it("pays 5%, 3% and 1% across three levels", async function () {
      const { referral, token, alice, bob, carol, dave } = await loadFixture(withMember);
      await referral.connect(bob).register(alice.address);
      await referral.connect(carol).register(bob.address);
      await expect(referral.connect(dave).register(carol.address))
        .to.changeTokenBalances(token, [carol, bob, alice], [REF(5), REF(3), REF(1)]);
    });

    it("pays the referrer again on renewal", async function () {
      const { referral, token, alice, bob } = await loadFixture(withMember);
      await referral.connect(bob).register(alice.address);
      await expect(referral.connect(bob).subscribe(bob.address))
        .to.changeTokenBalance(token, alice, REF("2.5"));
    });
  });

  describe("Upgrading Referral", function () {
    it("moves storage to a new version and keeps every member", async function () {
      const { referral, token, nft, store, alice, bob } = await loadFixture(withMember);
      await referral.connect(bob).register(alice.address);
      const v2 = await ethers.deployContract("Referral", [token.target, nft.target]);

      await expect(referral.migrateStorage(v2.target))
        .to.emit(referral, "ReferralStorageMigrated").withArgs(store.target, v2.target);
      await v2.setReferralStorage(store.target);
      await nft.setReferralContract(v2.target);

      const a = await v2.getUserStats(alice.address);
      expect(a.isRegistered).to.equal(true);
      expect(a.tokenID).to.equal(1);
      expect(a.referralCount).to.equal(1);
      expect(await store.getReferrals(alice.address)).to.deep.equal([bob.address]);

      await token.connect(alice).approve(v2.target, REF(50));
      await v2.connect(alice).subscribe(alice.address);
      expect(await nft.isActive(1)).to.equal(true);
      await expect(referral.connect(alice).subscribe(alice.address))
        .to.be.revertedWith("Storage not connected");
    });

    it("only lets the owner migrate, and only to a contract", async function () {
      const { referral, stranger } = await loadFixture(withMember);
      await expect(referral.connect(stranger).migrateStorage(referral.target))
        .to.be.revertedWithCustomError(referral, "OwnableUnauthorizedAccount");
      await expect(referral.migrateStorage(stranger.address))
        .to.be.revertedWith("New owner is not a contract");
    });
  });
});
