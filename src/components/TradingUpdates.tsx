import { useCallback, useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Clock, MessageCircle } from 'lucide-react';
import { formatUnits } from 'viem';
import { getUpdates, type Update } from '../lib/web3/updates';
import { Notice } from './Notice';

const ICONS = {
  buy: <ArrowUpRight className="w-5 h-5 text-green-400" />,
  sell: <ArrowDownRight className="w-5 h-5 text-red-400" />,
  update: <MessageCircle className="w-5 h-5 text-cyan-400" />,
};

const money = (n: bigint) => Number(formatUnits(n, 18)).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const percent = (n: bigint) => `${n > 0n ? '+' : ''}${Number(formatUnits(n, 18)).toFixed(2)}%`;

/** Posts from the TradingUpdates contract, newest first. */
export function TradingUpdates() {
  const [posts, setPosts] = useState<Update[]>([]);
  const [state, setState] = useState<'loading' | 'more' | 'end' | 'error'>('loading');

  const load = useCallback(async (offset: number) => {
    setState('loading');
    try {
      const page = await getUpdates(offset);
      setPosts((before) => [...before.slice(0, offset), ...page.posts]);
      setState(page.more ? 'more' : 'end');
    } catch (error) {
      console.error(error);
      setState('error');
    }
  }, []);

  useEffect(() => { load(0); }, [load]);

  if (state === 'end' && posts.length === 0) return <Notice>No updates have been posted yet.</Notice>;

  return (
    <div className="container mx-auto px-4 py-8 space-y-4">
      <h1 className="text-3xl font-bold text-white mb-4">Updates</h1>
      {posts.map((post) => (
        <article key={post.id} className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6 text-white">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="flex items-center gap-2 mb-2 text-lg font-bold">{ICONS[post.type]}{post.title}</h2>
              <p className="text-gray-300">{post.description}</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-gray-300">{post.asset}</div>
              {post.price > 0n && <div className="font-mono">{money(post.price)}</div>}
              {post.change !== 0n && (
                <div className={`text-sm ${post.change > 0n ? 'text-green-400' : 'text-red-400'}`}>{percent(post.change)}</div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-1 text-sm text-gray-400">
            <Clock className="w-4 h-4" />
            <time dateTime={post.time.toISOString()}>{post.time.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}</time>
          </div>
        </article>
      ))}
      {state === 'loading' && <p role="status" className="text-gray-300">Reading updates…</p>}
      {state === 'more' && (
        <button onClick={() => load(posts.length)} className="px-4 py-2 rounded-lg text-white bg-cyan-600 hover:bg-cyan-500">Older updates</button>
      )}
      {state === 'error' && <Notice bad>The updates could not be read. Check your connection and reload.</Notice>}
    </div>
  );
}
