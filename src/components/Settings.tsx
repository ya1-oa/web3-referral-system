import { Link } from 'react-router-dom';
import type { Address } from 'viem';
import type { UserStats } from '../lib/web3/types';
import { InviteLink } from './InviteLink';
import { MembershipCard } from './MembershipCard';

export function Settings({ stats, address, onDisconnect }: { stats: UserStats; address: Address; onDisconnect: () => void }) {
  const card = 'bg-[#112A45] border border-cyan-900/50 rounded-xl p-6';
  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold text-white">Settings</h1>
      <div className={card}>
        <div className="text-sm text-gray-300">Wallet</div>
        <code className="block text-white break-all my-2">{address}</code>
        <button onClick={onDisconnect} className="text-red-300 underline">Disconnect</button>
      </div>
      <div className={card}>
        <MembershipCard address={address} />
        <Link to={stats.isRegistered ? '/subscription' : '/register'} className="inline-block mt-4 text-cyan-300 underline">
          {stats.isRegistered ? 'Manage membership' : 'Join'}
        </Link>
      </div>
      {stats.isRegistered && <div className={card}><InviteLink address={address} /></div>}
    </div>
  );
}
