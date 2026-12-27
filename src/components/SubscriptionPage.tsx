import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { TestTube } from 'lucide-react';
import type { Address } from 'viem';
import { useMembership } from '../lib/web3/hooks';
import { getArtwork, renewSubscription } from '../lib/web3/referral';
import type { UserStats } from '../lib/web3/types';
import { reason, timeLeft } from '../lib/web3/utils';
import { Notice } from './Notice';

export function SubscriptionPage({ stats, address }: { stats: UserStats; address: Address }) {
  const { data, loading, error, refresh } = useMembership(address);
  const [renewing, setRenewing] = useState(false);
  const [image, setImage] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

  // The picture comes from a file server and can be slow, so the rest of the page never waits for it.
  const uri = data?.uri;
  useEffect(() => {
    let current = true;
    if (uri) getArtwork(uri).then((src) => current && setImage(src));
    return () => { current = false; };
  }, [uri]);

  if (!stats.isRegistered) return <Navigate to="/register" replace />;
  if (loading) return <Notice>Reading your membership…</Notice>;
  if (error || !data) return <Notice bad>Your membership could not be read. Check your connection and reload.</Notice>;

  const renew = async () => {
    setRenewing(true);
    setMessage(null);
    try {
      await renewSubscription();
      await refresh();
      setMessage({ text: 'Renewed.', bad: false });
    } catch (err) {
      setMessage({ text: reason(err), bad: true });
    } finally {
      setRenewing(false);
    }
  };

  const row = 'flex items-center justify-between p-3 bg-[#0A1929] rounded-lg border border-cyan-900/30';
  return (
    <div className="py-12 px-4 max-w-md mx-auto">
      <div className="text-center mb-8">
        <TestTube className="mx-auto h-12 w-12 text-cyan-400" />
        <h1 className="mt-6 text-3xl font-bold text-white">Your membership</h1>
      </div>
      <div className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6 shadow-xl space-y-4">
        {image && (
          <img src={image} alt="" className="w-48 h-48 mx-auto rounded-lg border-2 border-cyan-500/30" />
        )}
        <div className={row}>
          <span className="text-gray-300">Status</span>
          <span className={data.active ? 'text-green-400' : 'text-red-400'}>{data.active ? 'Active' : 'Ended'}</span>
        </div>
        <div className={row}>
          <span className="text-gray-300">Time left</span>
          <span className="text-cyan-300">{timeLeft(data.secondsLeft)}</span>
        </div>
        <button
          disabled={renewing}
          onClick={renew}
          className="w-full py-3 px-4 rounded-lg text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-300 disabled:opacity-50"
        >
          {renewing ? 'Waiting for your wallet…' : data.active ? 'Add another period' : 'Renew'}
        </button>
        <p role="status" className={message?.bad ? 'text-red-300 text-sm' : 'text-green-300 text-sm'}>{message?.text}</p>
      </div>
    </div>
  );
}
