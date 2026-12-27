import type { Address } from 'viem';
import { useMembership } from '../lib/web3/hooks';
import { timeLeft } from '../lib/web3/utils';

export function MembershipCard({ address }: { address: Address }) {
  const { data, loading, error } = useMembership(address);
  if (loading) return <div className="text-gray-300">Reading your membership…</div>;
  if (error) return <div className="text-red-300">Your membership could not be read.</div>;
  if (!data) return <div className="text-gray-300">No membership yet</div>;
  return (
    <div>
      <div className="text-xs text-cyan-400 font-mono mb-4">MEMBERSHIP</div>
      <div className={`text-2xl font-bold mb-1 ${data.active ? 'text-green-400' : 'text-red-400'}`}>
        {data.active ? 'Active' : 'Ended'}
      </div>
      <div className="text-gray-400 text-sm">
        {data.active ? `${timeLeft(data.secondsLeft)} left` : 'Renew to earn from invites again'}
      </div>
    </div>
  );
}
