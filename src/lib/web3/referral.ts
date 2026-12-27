import { formatEther, zeroAddress, type Address } from 'viem';
import { contractABI, nftABI, tokenABI } from './abi';
import { CONTRACT_ADDRESS, NFT_CONTRACT_ADDRESS, REWARD_TOKEN_ADDRESS } from './config';
import { getWalletClient, publicClient, switchChain } from './contract';
import type { NetworkMember, ReferralInfo, UserStats } from './types';

const referral = { address: CONTRACT_ADDRESS, abi: contractABI } as const;
const token = { address: REWARD_TOKEN_ADDRESS, abi: tokenABI } as const;
const nft = { address: NFT_CONTRACT_ADDRESS, abi: nftABI } as const;
const PAGE = 100n;

// ------------------------------------------------------------ reading

export async function getUserStats(address: Address): Promise<UserStats> {
  const [referrer, referralCount, totalRewards, isRegistered, isSubscribed, tokenID] =
    await publicClient.readContract({ ...referral, functionName: 'getUserStats', args: [address] });
  return { referrer, referralCount, totalRewards, isRegistered, isSubscribed, tokenID };
}

async function getReferralTree(address: Address): Promise<ReferralInfo[]> {
  const rows: { addr: Address; level: bigint; rewardsEarned: bigint }[] = [];
  try {
    for (let offset = 0n; ; offset += PAGE) {
      const page = await publicClient.readContract({
        ...referral, functionName: 'getReferralTreePage', args: [address, offset, PAGE],
      });
      rows.push(...page);
      if (BigInt(page.length) < PAGE) break;
    }
  } catch {
    // Contracts deployed before paging was added answer with the whole tree.
    rows.splice(0, rows.length, ...await publicClient.readContract({
      ...referral, functionName: 'getReferralTree', args: [address],
    }));
  }
  return rows.map((r) => ({ addr: r.addr, level: Number(r.level), reward: r.rewardsEarned }));
}

/** Everyone below this address, with who invited them and whether they are a member today. */
export async function getNetwork(address: Address): Promise<NetworkMember[]> {
  const tree = await getReferralTree(address);
  const stats: { referrer: Address; isSubscribed: boolean }[] = [];
  for (let i = 0; i < tree.length; i += Number(PAGE)) {
    const batch = tree.slice(i, i + Number(PAGE)).map((r) => r.addr);
    stats.push(...await publicClient.readContract({ ...referral, functionName: 'batchGetUserStats', args: [batch] }));
  }
  return tree.map((r, i) => ({ ...r, invitedBy: stats[i].referrer, active: stats[i].isSubscribed }));
}

export async function getMembership(address: Address) {
  const { tokenID, isSubscribed } = await getUserStats(address);
  if (tokenID === 0n) return null;
  const [secondsLeft, uri] = await Promise.all([
    publicClient.readContract({ ...nft, functionName: 'timeUntilExpired', args: [tokenID] }),
    publicClient.readContract({ ...nft, functionName: 'tokenURI', args: [tokenID] }),
  ]);
  return { secondsLeft, active: isSubscribed, uri };
}

/** The picture named in the membership's metadata, or null when the file cannot be reached. */
export async function getArtwork(uri: string): Promise<string | null> {
  try {
    const metadata = await (await fetch(uri, { signal: AbortSignal.timeout(8000) })).json();
    return typeof metadata.image === 'string' ? metadata.image : null;
  } catch {
    return null;
  }
}

export const getPrices = async () => {
  const [join, renew] = await Promise.all([
    publicClient.readContract({ ...referral, functionName: 'registrationAmount' }),
    publicClient.readContract({ ...referral, functionName: 'subscriptionAmount' }),
  ]);
  return { join, renew };
};

/** Calls back whenever someone joins or renews. Returns a function that stops it. */
export function watchMembers(onChange: () => void) {
  const watch = (eventName: 'UserRegistered' | 'SubscriptionRenewed') =>
    publicClient.watchContractEvent({ ...referral, eventName, onLogs: onChange, onError: console.error });
  const stops = [watch('UserRegistered'), watch('SubscriptionRenewed')];
  return () => stops.forEach((stop) => stop());
}

// ------------------------------------------------------------ paying

async function pay(amount: bigint, functionName: 'register' | 'subscribe', argument: (me: Address) => Address) {
  await switchChain();
  const wallet = getWalletClient();
  const [account] = await wallet.getAddresses();
  if (!account) throw new Error('Connect your wallet first.');

  const balance = await publicClient.readContract({ ...token, functionName: 'balanceOf', args: [account] });
  if (balance < amount) {
    throw new Error(`This costs ${formatEther(amount)} REF and your wallet holds ${formatEther(balance)}.`);
  }
  // Allow exactly this payment, never more.
  const allowed = await publicClient.readContract({ ...token, functionName: 'allowance', args: [account, CONTRACT_ADDRESS] });
  if (allowed < amount) {
    const hash = await wallet.writeContract({ ...token, functionName: 'approve', args: [CONTRACT_ADDRESS, amount], account });
    await publicClient.waitForTransactionReceipt({ hash });
  }
  // Ask the contract first, so a refusal shows its reason and costs no gas.
  const { request } = await publicClient.simulateContract({
    ...referral, functionName, args: [argument(account)], account,
  });
  const hash = await wallet.writeContract(request);
  const receipt = await publicClient.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error('The network rejected the payment. Nothing was charged.');
  return hash;
}

export const registerUser = async (invitedBy?: Address) =>
  pay((await getPrices()).join, 'register', () => invitedBy ?? zeroAddress);

export const renewSubscription = async () => pay((await getPrices()).renew, 'subscribe', (me) => me);
