import type { Address } from 'viem';
import { hardhat, polygon, polygonAmoy } from 'viem/chains';

// Everything here can be changed in .env. See .env.example.
const env = import.meta.env;

export const CONTRACT_ADDRESS = (env.VITE_REFERRAL_CONTRACT || '0xA91eAa7AF7b24B4BaCe0e9777EABf7401d392571') as Address;
export const REWARD_TOKEN_ADDRESS = (env.VITE_TOKEN_CONTRACT || '0x973760328D25Dd01B205B6bf7fCa71b495c0FFbb') as Address;
export const NFT_CONTRACT_ADDRESS = (env.VITE_NFT_CONTRACT || '0x9c558a277F2729fda949cd35d5d9c901a030eFAd') as Address;
export const UPDATES_CONTRACT_ADDRESS = (env.VITE_UPDATES_CONTRACT || undefined) as Address | undefined;

const chains = { [polygon.id]: polygon, [polygonAmoy.id]: polygonAmoy, [hardhat.id]: hardhat };
const id = Number(env.VITE_CHAIN_ID || polygon.id);
if (!(id in chains)) throw new Error(`VITE_CHAIN_ID ${id} is not one of ${Object.keys(chains).join(', ')}`);

export const CHAIN = chains[id as keyof typeof chains];
export const RPC_URL: string =
  env.VITE_RPC_URL || (id === polygon.id ? 'https://polygon-bor-rpc.publicnode.com' : CHAIN.rpcUrls.default.http[0]);
