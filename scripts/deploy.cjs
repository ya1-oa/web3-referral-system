// Deploys everything, connects it, and prints the settings the site needs.
//   npm run deploy:local      after `npm run chain`. Also hands out REF and writes the site's settings.
//   npm run deploy:polygon    with POLYGON_PRIVATE_KEY in .env
const { writeFileSync } = require("node:fs");
const { ethers, network } = require("hardhat");

const ACTIVE = "https://gateway.pinata.cloud/ipfs/QmUzmVgF7yiU2cvEX8p2hsx1UVNsnjAKBZCuJhvyhHkWfH";
const ENDED = "https://gateway.pinata.cloud/ipfs/QmUCGFHX4jdkiFpFMQoh8y6ugt9eY4uRsiLRx3i8A62efu";
const REF = (n) => ethers.parseEther(String(n));

async function deploy(name, ...args) {
  const contract = await ethers.deployContract(name, args);
  await contract.waitForDeployment();
  console.log(`${name.padEnd(16)} ${contract.target}`);
  return contract;
}
const done = async (tx) => (await tx).wait();

async function main() {
  const [owner, member, friend] = await ethers.getSigners();
  if (!owner) throw new Error("Set POLYGON_PRIVATE_KEY in .env first.");
  const { chainId } = await ethers.provider.getNetwork();
  const local = chainId === 31337n;
  console.log(`Deploying to ${network.name} (chain ${chainId}) from ${owner.address}\n`);

  const token = process.env.TOKEN_ADDRESS
    ? await ethers.getContractAt("ReferralToken", process.env.TOKEN_ADDRESS)
    : await deploy("ReferralToken");
  const nft = await deploy("SubscriptionNFT", owner.address);
  const store = await deploy("ReferralStorage");
  const referral = await deploy("Referral", token.target, nft.target);
  const updates = await deploy("TradingUpdates");

  await done(nft.setActiveBaseURI(ACTIVE));
  await done(nft.setExpiredBaseURI(ENDED));
  await done(nft.setReferralContract(referral.target));
  await done(referral.setReferralStorage(store.target));
  await done(referral.updatePayout(owner.address));
  await done(store.transferOwnership(referral.target));

  const settings = [
    `VITE_CHAIN_ID=${chainId}`,
    `VITE_REFERRAL_CONTRACT=${referral.target}`,
    `VITE_TOKEN_CONTRACT=${token.target}`,
    `VITE_NFT_CONTRACT=${nft.target}`,
    `VITE_UPDATES_CONTRACT=${updates.target}`,
  ].join("\n");

  if (!local) return console.log(`\nPut this in .env for the site:\n\n${settings}`);

  // Something to look at: one member who can invite people, a friend with REF to join with, and a post.
  await done(token.transfer(member.address, REF(1000)));
  await done(token.transfer(friend.address, REF(1000)));
  await done(token.connect(member).approve(referral.target, REF(100)));
  await done(referral.connect(member).register(ethers.ZeroAddress));
  await done(updates.createPost(0, "Bought BTC", "Broke above last week's high on rising volume.", "BTC", REF(98250), REF("2.4"), true));

  writeFileSync(".env.development.local", settings + "\n");
  console.log(`
Settings written to .env.development.local. Start the site with: npm run dev
Then import one of the test keys that \`npm run chain\` printed into your wallet:
  Account #1  ${member.address}  is already a member
  Account #2  ${friend.address}  has 1000 REF and can join with this link:
  http://localhost:5173/?ref=${member.address}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
