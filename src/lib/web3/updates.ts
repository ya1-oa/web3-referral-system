import { updatesABI } from './abi';
import { UPDATES_CONTRACT_ADDRESS } from './config';
import { publicClient } from './contract';

const TYPES = ['buy', 'sell', 'update'] as const;
const PAGE = 10;

export interface Update {
  id: number;
  type: (typeof TYPES)[number];
  title: string;
  description: string;
  asset: string;
  price: bigint;
  change: bigint;
  time: Date;
}

export async function getUpdates(offset: number): Promise<{ posts: Update[]; more: boolean }> {
  if (!UPDATES_CONTRACT_ADDRESS) return { posts: [], more: false };
  const rows = await publicClient.readContract({
    address: UPDATES_CONTRACT_ADDRESS,
    abi: updatesABI,
    functionName: 'getLatestPosts',
    args: [BigInt(PAGE), BigInt(offset)],
  });
  return {
    more: rows.length === PAGE,
    posts: rows.map((r) => ({
      id: Number(r.id), type: TYPES[r.updateType], title: r.title, description: r.description,
      asset: r.asset, price: r.price, change: r.change, time: new Date(Number(r.timestamp) * 1000),
    })),
  };
}
