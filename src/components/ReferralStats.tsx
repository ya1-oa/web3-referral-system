import type { ReactNode } from 'react';
import { Award, BarChart2, Share2, Users } from 'lucide-react';
import type { Address } from 'viem';
import { useNetwork } from '../lib/web3/hooks';
import type { NetworkMember, UserStats } from '../lib/web3/types';
import { averageReward, formatReward, shortenAddress } from '../lib/web3/utils';
import { InviteLink } from './InviteLink';
import { MembershipCard } from './MembershipCard';
import { Notice } from './Notice';

const Card = ({ children }: { children: ReactNode }) => (
  <div className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6">{children}</div>
);

function Stat({ icon: Icon, tag, value, label }: { icon: typeof Users; tag: string; value: string; label: string }) {
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <Icon className="w-6 h-6 text-cyan-400" />
        <span className="text-xs text-cyan-400 font-mono">{tag}</span>
      </div>
      <div className="text-2xl font-bold text-white mb-1">{value}</div>
      <div className="text-gray-400 text-sm">{label}</div>
    </Card>
  );
}

function Row({ member, showInviter }: { member: NetworkMember; showInviter: boolean }) {
  return (
    <li className="flex items-center justify-between bg-[#1a365d] p-3 rounded-lg">
      <span className="text-white font-mono" title={member.addr}>
        {shortenAddress(member.addr)}
        {showInviter && <span className="text-gray-300 text-sm ml-2">(via {shortenAddress(member.invitedBy)})</span>}
        {!member.active && <span className="text-red-300 text-sm ml-2">ended</span>}
      </span>
      <span className="text-cyan-300">{formatReward(member.reward)} REF</span>
    </li>
  );
}

/** The member's page: totals, their invite link, and everyone below them. */
export function ReferralStats({ stats, address }: { stats: UserStats; address: Address }) {
  const { data: network, loading, error } = useNetwork(address);

  if (loading) return <Notice>Reading your network…</Notice>;
  if (error || !network) return <Notice bad>Your network could not be read. Check your connection and reload.</Notice>;

  const level = (n: number) => network.filter((m) => m.level === n);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-8">Your network</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Stat icon={Users} tag="NETWORK" value={String(network.length)} label={`${stats.referralCount} invited by you`} />
        <Stat
          icon={Award}
          tag="REWARDS"
          value={`${formatReward(stats.totalRewards)} REF`}
          label={`${averageReward(stats.totalRewards, stats.referralCount)} REF for each person you invited`}
        />
        <Stat icon={BarChart2} tag="ACTIVITY" value={String(network.filter((m) => m.active).length)} label="Active members" />
        <Card><MembershipCard address={address} /></Card>
      </div>

      <div className="mb-8"><Card><InviteLink address={address} /></Card></div>

      <Card>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xl font-bold text-white">Everyone below you</h2>
          <Share2 className="w-5 h-5 text-cyan-400" />
        </div>
        <p className="text-gray-400 text-sm mb-6">The amount is what one new registration at that level pays you.</p>
        {network.length === 0 && <p className="text-gray-300">Nobody yet. Send someone your invite link.</p>}
        {[1, 2, 3].map((n) => level(n).length > 0 && (
          <section key={n} className="mb-6">
            <h3 className="text-cyan-400 text-sm mb-2">
              Level {n}, {level(n).length} {level(n).length === 1 ? 'person' : 'people'}
            </h3>
            <ul className="space-y-2">
              {level(n).map((m) => <Row key={m.addr} member={m} showInviter={n > 1} />)}
            </ul>
          </section>
        ))}
      </Card>
    </div>
  );
}
