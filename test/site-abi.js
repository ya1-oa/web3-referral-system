const { expect } = require("chai");
const { readFileSync } = require("node:fs");
const { artifacts, ethers } = require("hardhat");
const ts = require("typescript");

// The site carries a short hand-written ABI so it builds without compiling the contracts.
// This fails if a contract changes and the site's copy does not.
describe("The site's ABI", function () {
  const source = readFileSync("src/lib/web3/abi.ts", "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } });
  const site = {};
  new Function("require", "exports", outputText)(require, site);

  for (const [name, contract] of [
    ["contractABI", "Referral"], ["tokenABI", "ReferralToken"], ["nftABI", "SubscriptionNFT"], ["updatesABI", "TradingUpdates"],
  ]) {
    it(`matches ${contract}`, async function () {
      const real = new ethers.Interface((await artifacts.readArtifact(contract)).abi);
      const used = new ethers.Interface(site[name]);
      for (const item of used.fragments) {
        const match = item.type === "event" ? real.getEvent(item.name) : real.getFunction(item.format("sighash"));
        expect(match, item.name).to.not.equal(null);
        const types = (list) => list.map((x) => x.format("sighash"));
        expect(types(item.inputs)).to.deep.equal(types(match.inputs));
        if (item.type === "function") {
          expect(types(item.outputs), item.name).to.deep.equal(types(match.outputs));
          expect(item.stateMutability).to.equal(match.stateMutability);
        }
      }
    });
  }
});
