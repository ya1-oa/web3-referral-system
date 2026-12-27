const { expect } = require("chai");
const { ethers } = require("hardhat");
const { loadFixture, time } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const REF = (n) => ethers.parseEther(String(n));
const NONE = ethers.ZeroAddress;
const DAY = 24 * 60 * 60;
const PERIOD = 30 * DAY; // the default in SubscriptionNFT.sol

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

    it("skips a referrer whose membership has ended, and still pays the next one", async function () {
      const { referral, token, alice, bob, carol } = await loadFixture(withMember);
      await time.increase(PERIOD - DAY);
      await referral.connect(bob).register(alice.address);
      await referral.connect(alice).subscribe(alice.address);
      await time.increase(PERIOD); // Bob has ended, Alice has a day less than a month left
      expect(await referral.checkSubscriptionStatus(bob.address)).to.equal(false);
      expect(await referral.checkSubscriptionStatus(alice.address)).to.equal(true);
      // Nothing has written to Bob's record since it ended. The contract has to look at the date itself.
      expect((await referral.referralStorage().then((a) => ethers.getContractAt("ReferralStorage", a))
        .then((c) => c.getUser(bob.address))).isSubscribed).to.equal(true);
      await expect(referral.connect(carol).register(bob.address))
        .to.changeTokenBalances(token, [bob, alice], [0, REF(3)]);
    });

    it("pays out of the payment itself, so taking the profit never leaves a referrer unpaid", async function () {
      const { referral, token, stranger, alice, bob, carol } = await loadFixture(withMember);
      await referral.updatePayout(stranger.address);
      await expect(referral.payoutProfit()).to.changeTokenBalances(token, [referral, stranger], [-REF(100), REF(100)]);
      expect(await token.balanceOf(referral.target)).to.equal(0);
      await expect(referral.connect(bob).register(alice.address))
        .to.changeTokenBalances(token, [bob, alice, referral], [-REF(100), REF(5), REF(95)]);
      await referral.payoutProfit();
      await expect(referral.connect(bob).subscribe(bob.address))
        .to.changeTokenBalance(token, alice, REF("2.5"));
    });

    it("never lets the rates add up to more than the payment", async function () {
      const { referral, token, alice, bob } = await loadFixture(withMember);
      await expect(referral.updateReferralRewards([9000, 1000, 1])).to.be.revertedWith("Rewards exceed the payment");
      await referral.updateReferralRewards([10000, 0, 0]);
      await expect(referral.connect(bob).register(alice.address))
        .to.changeTokenBalances(token, [alice, referral], [REF(100), 0]);
    });

    it("refuses an invite from someone who is not a member", async function () {
      const { referral, alice, stranger } = await loadFixture(deploy);
      await expect(referral.connect(alice).register(stranger.address)).to.be.revertedWith("Referrer is not a member");
      await expect(referral.connect(alice).register(alice.address)).to.be.revertedWith("Cannot refer yourself");
    });

    it("works with tokens that return nothing, and refuses tokens that take a fee", async function () {
      const [owner, alice] = await ethers.getSigners();
      for (const [name, ok] of [["NoReturnToken", true], ["FeeToken", false]]) {
        const token = await ethers.deployContract(name);
        const nft = await ethers.deployContract("SubscriptionNFT", [owner.address]);
        const store = await ethers.deployContract("ReferralStorage");
        const referral = await ethers.deployContract("Referral", [token.target, nft.target]);
        await nft.setReferralContract(referral.target);
        await referral.setReferralStorage(store.target);
        await store.transferOwnership(referral.target);
        await token.mint(alice.address, REF(200));
        await token.connect(alice).approve(referral.target, REF(200));
        const join = referral.connect(alice).register(NONE);
        if (ok) {
          await join;
          expect(await token.balanceOf(referral.target)).to.equal(REF(100));
        } else await expect(join).to.be.revertedWith("Token takes a fee");
      }
    });
  });

  describe("Length of a membership", function () {
    it("lasts 30 days unless the owner changes it, in one place", async function () {
      const { referral, nft, alice, bob, stranger } = await loadFixture(withMember);
      expect(await nft.timeUntilExpired(1)).to.equal(PERIOD);
      await referral.updateSubscriptionDuration(7 * DAY);
      expect(await nft.subscriptionDuration()).to.equal(7 * DAY);
      expect(await referral.subscriptionDuration()).to.equal(7 * DAY);
      await referral.connect(bob).register(NONE);
      expect(await nft.timeUntilExpired(2)).to.equal(7 * DAY);
      expect(await nft.timeUntilExpired(1)).to.be.greaterThan(29 * DAY); // time already bought is untouched
      await expect(referral.connect(stranger).updateSubscriptionDuration(1))
        .to.be.revertedWithCustomError(referral, "OwnableUnauthorizedAccount");
      await expect(nft.connect(alice).setSubscriptionDuration(1)).to.be.revertedWith("Not authorized");
      await expect(referral.updateSubscriptionDuration(0)).to.be.revertedWith("Duration is zero");
    });

    it("adds an early renewal to the time that is left", async function () {
      const { referral, nft, alice } = await loadFixture(withMember);
      const end = await nft.expiresAt(1);
      await time.increase(10 * DAY);
      await expect(referral.connect(alice).subscribe(alice.address))
        .to.emit(referral, "SubscriptionRenewed").withArgs(alice.address, 1, end + BigInt(PERIOD));
      expect(await nft.expiresAt(1)).to.equal(end + BigInt(PERIOD));
    });

    it("belongs to one wallet and cannot be moved", async function () {
      const { nft, alice, bob } = await loadFixture(withMember);
      await expect(nft.connect(alice).transferFrom(alice.address, bob.address, 1))
        .to.be.revertedWithCustomError(nft, "NotTransferable");
      await nft.connect(alice).approve(bob.address, 1);
      await expect(nft.connect(bob)["safeTransferFrom(address,address,uint256)"](alice.address, bob.address, 1))
        .to.be.revertedWithCustomError(nft, "NotTransferable");
      expect(await nft.ownerOf(1)).to.equal(alice.address);
    });

    it("only lets the Referral contract mint and renew", async function () {
      const { nft, alice } = await loadFixture(withMember);
      await expect(nft.mint(alice.address)).to.be.revertedWith("Only referral contract");
      await expect(nft.renewSubscription(1, alice.address)).to.be.revertedWith("Only referral contract");
    });
  });

  describe("Reading the network", function () {
    // alice -> 5 friends, each friend -> 2 friends, each of those -> 1 friend, who invites one more (too deep to show)
    async function network() {
      const c = await deploy();
      const people = (await ethers.getSigners()).slice(7, 20);
      const wallets = [...people];
      while (wallets.length < 26) {
        const w = ethers.Wallet.createRandom().connect(ethers.provider);
        await c.owner.sendTransaction({ to: w.address, value: ethers.parseEther("1") });
        wallets.push(w);
      }
      const join = async (from) => {
        const w = wallets.shift();
        await c.token.transfer(w.address, REF(100));
        await c.token.connect(w).approve(c.referral.target, REF(100));
        await c.referral.connect(w).register(from);
        return w.address;
      };
      await c.referral.connect(c.alice).register(NONE);
      const expected = [], direct = [];
      for (let i = 0; i < 5; i++) direct.push(await join(c.alice.address));
      for (const a of direct) {
        expected.push([a, 1n]);
        for (let j = 0; j < 2; j++) {
          const b = await join(a);
          expected.push([b, 2n]);
          const d = await join(b);
          expected.push([d, 3n]);
          if (a === direct[0] && j === 0) await join(d);
        }
      }
      return { ...c, expected, direct };
    }

    it("reads the tree in pages that join up exactly", async function () {
      const { referral, alice, expected } = await loadFixture(network);
      const flat = (rows) => rows.map((x) => [x.addr, x.level]);
      expect(await referral.getReferralTreeSize(alice.address)).to.equal(25);
      expect(flat(await referral.getReferralTree(alice.address))).to.deep.equal(expected);
      for (const size of [1, 4, 7, 25, 100]) {
        const got = [];
        for (let at = 0; ; at += size) {
          const page = await referral.getReferralTreePage(alice.address, at, size);
          if (!page.length) break;
          got.push(...flat(page));
        }
        expect(got).to.deep.equal(expected);
      }
    });

    it("costs the same to read the first page however large the network grows", async function () {
      const { referral, token, alice, stranger } = await loadFixture(network);
      const gas = () => referral.getReferralTreePage.estimateGas(alice.address, 0, 3);
      const before = await gas();
      await token.transfer(stranger.address, REF(100));
      await token.connect(stranger).approve(referral.target, REF(100));
      await referral.connect(stranger).register(alice.address);
      expect(await referral.getReferralTreeSize(alice.address)).to.equal(26);
      expect(await gas()).to.equal(before);
    });

    it("shows rewards at the rates the contract is using now", async function () {
      const { referral, alice } = await loadFixture(network);
      const at = async () => (await referral.getReferralTree(alice.address)).slice(0, 3).map((x) => x.rewardsEarned);
      expect(await at()).to.deep.equal([REF(5), REF(3), REF(1)]);
      await referral.updateReferralRewards([1000, 200, 50]);
      expect(await at()).to.deep.equal([REF(10), REF(2), REF("0.5")]);
    });

    it("pages the people someone invited, with live status", async function () {
      const { referral, store, alice, direct } = await loadFixture(network);
      expect(await store.getReferralCount(alice.address)).to.equal(5);
      expect(await store.getReferralsPage(alice.address, 3, 10)).to.deep.equal(direct.slice(3));
      expect(await store.getReferralsPage(alice.address, 5, 10)).to.deep.equal([]);
      const page = await referral.getUserReferralsPage(alice.address, 1, 2);
      expect(page.map((u) => u.referralCount)).to.deep.equal([2n, 2n]);
      expect(page.every((u) => u.isSubscribed)).to.equal(true);
      await time.increase(PERIOD);
      expect((await referral.getUserReferrals(alice.address)).some((u) => u.isSubscribed)).to.equal(false);
      expect((await referral.batchGetUserStats(direct)).some((u) => u.isSubscribed)).to.equal(false);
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
