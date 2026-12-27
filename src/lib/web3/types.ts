import type { Address } from 'viem';

export interface UserStats {
  referrer: Address;
  referralCount: bigint;
  totalRewards: bigint;
  isRegistered: boolean;
  isSubscribed: boolean;
  tokenID: bigint;
}

export interface ReferralInfo {
  addr: Address;
  level: number;
  /** What one registration at this level pays the person looking at the page. */
  reward: bigint;
}

export interface NetworkMember extends ReferralInfo {
  invitedBy: Address;
  active: boolean;
}
