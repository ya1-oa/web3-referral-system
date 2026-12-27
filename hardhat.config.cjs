require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  // Tests and local runs never touch a real network. Name one to deploy: --network polygon
  defaultNetwork: "hardhat",
  networks: {
    localhost: { url: "http://127.0.0.1:8545" },
    polygon: {
      url: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
      chainId: 137,
      accounts: process.env.POLYGON_PRIVATE_KEY ? [process.env.POLYGON_PRIVATE_KEY] : [],
    },
  },
  etherscan: { apiKey: process.env.POLYGONSCAN_API_KEY },
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 200 } },
  },
};
