import { useCallback, useEffect, useState } from 'react';
import type { Address } from 'viem';
import { getMembership, getNetwork, getUserStats, watchMembers } from './referral';

/** Loads something about an address, and loads it again whenever a member joins or renews. */
function useOnChain<T>(address: Address | null, read: (address: Address) => Promise<T>) {
  const [state, setState] = useState<{ address: Address | null; data: T | null; error: Error | null }>(
    { address: null, data: null, error: null },
  );

  const refresh = useCallback(async () => {
    if (!address) return;
    try {
      const data = await read(address);
      setState({ address, data, error: null });
    } catch (error) {
      setState({ address, data: null, error: error as Error });
    }
  }, [address, read]);

  useEffect(() => {
    if (!address) return;
    let timer: ReturnType<typeof setTimeout>;
    refresh();
    // Several events can arrive in one block, so read once shortly after the last of them.
    const stop = watchMembers(() => {
      clearTimeout(timer);
      timer = setTimeout(refresh, 250);
    });
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [address, refresh]);

  const current = state.address === address;
  return {
    data: current ? state.data : null,
    error: current ? state.error : null,
    loading: address !== null && !current,
    refresh,
  };
}

export const useUserStats = (address: Address | null) => useOnChain(address, getUserStats);
export const useNetwork = (address: Address | null) => useOnChain(address, getNetwork);
export const useMembership = (address: Address | null) => useOnChain(address, getMembership);
