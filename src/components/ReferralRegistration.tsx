import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TestTube } from 'lucide-react';
import { isAddress, type Address } from 'viem';
import { forgetInvite, invitedBy } from '../lib/invite';
import { registerUser } from '../lib/web3/referral';
import type { UserStats } from '../lib/web3/types';
import { reason } from '../lib/web3/utils';
import { InviteLink } from './InviteLink';

interface Props {
  address: Address;
  stats: UserStats;
  onJoined: () => Promise<void>;
}

export function ReferralRegistration({ address, stats, onJoined }: Props) {
  const [inviter, setInviter] = useState<string>(() => invitedBy() ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const joined = stats.isRegistered;

  const register = async () => {
    const from = inviter.trim();
    if (from && !isAddress(from)) return setError('That is not a wallet address. It should start with 0x.');
    setLoading(true);
    setError(null);
    try {
      await registerUser(from ? (from as Address) : undefined);
      forgetInvite();
      await onJoined();
    } catch (err) {
      setError(reason(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="py-12 px-4 max-w-md mx-auto">
      <div className="text-center mb-8">
        <TestTube className="mx-auto h-12 w-12 text-cyan-400" />
        <h1 className="mt-6 text-3xl font-bold text-white">{joined ? 'You are a member' : 'Join the Trading Lab'}</h1>
        <p className="mt-2 text-sm text-gray-300">
          {joined ? 'Invite someone and you are paid the moment they join.' : 'The membership lives in your own wallet and pays you for the people you invite.'}
        </p>
      </div>

      <div className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6 shadow-xl space-y-6">
        {joined ? (
          <>
            <InviteLink address={address} />
            <Link to="/referrals" className="block text-center px-4 py-3 text-sm font-medium rounded-lg text-white bg-cyan-600 hover:bg-cyan-500">
              See your network
            </Link>
          </>
        ) : (
          <>
            <div>
              <div className="text-sm font-medium text-gray-300">Your wallet</div>
              <code className="block mt-1 p-3 bg-[#0A1929] rounded-lg text-sm text-gray-300 break-all">{address}</code>
            </div>
            <div>
              <label htmlFor="inviter" className="block text-sm font-medium text-gray-300">Who invited you? (optional)</label>
              <input
                id="inviter"
                value={inviter}
                onChange={(e) => setInviter(e.target.value)}
                placeholder="0x..."
                className="mt-1 block w-full rounded-lg border border-cyan-900/30 bg-[#0A1929] text-white px-3 py-2"
              />
            </div>
            <button
              onClick={register}
              disabled={loading}
              className="w-full py-3 px-4 rounded-lg text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-300 disabled:opacity-50"
            >
              {loading ? 'Waiting for your wallet…' : 'Join'}
            </button>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          </>
        )}
      </div>
    </div>
  );
}
