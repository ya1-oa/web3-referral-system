import { BaseError, ContractFunctionRevertedError, formatEther } from 'viem';

/** 2500000000000000000n becomes "2.5". Exact, because it never goes through a floating point number. */
export const formatReward = (amount: bigint) => formatEther(amount);

/** Total divided by people, in tokens, to two places. */
export function averageReward(total: bigint, people: bigint) {
  if (people === 0n) return '0';
  const hundredths = (total * 100n) / people / 10n ** 18n;
  return (Number(hundredths) / 100).toString();
}

export const shortenAddress = (address: string) => `${address.slice(0, 6)}...${address.slice(-4)}`;

export const sameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export function timeLeft(seconds: bigint) {
  const n = Number(seconds);
  if (n <= 0) return 'Ended';
  const unit = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`;
  if (n >= 86400) return unit(Math.floor(n / 86400), 'day');
  if (n >= 3600) return unit(Math.floor(n / 3600), 'hour');
  return unit(Math.max(1, Math.floor(n / 60)), 'minute');
}

/** The contract's own words when it refused, otherwise a short version of what went wrong. */
export function reason(error: unknown) {
  if (error instanceof BaseError) {
    const revert = error.walk((e) => e instanceof ContractFunctionRevertedError);
    if (revert instanceof ContractFunctionRevertedError) return revert.reason ?? revert.shortMessage;
    return error.shortMessage;
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}
