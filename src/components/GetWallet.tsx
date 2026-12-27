import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Address } from 'viem';
import { CHAIN } from '../lib/web3/config';
import { addTokenToWallet, connect, switchChain } from '../lib/web3/contract';
import { reason } from '../lib/web3/utils';

const WALLETS = [
  ['MetaMask', 'https://metamask.io/download/'],
  ['Rabby', 'https://rabby.io/'],
  ['Coinbase Wallet', 'https://www.coinbase.com/wallet/downloads'],
];

const button = 'px-4 py-2 rounded-lg font-medium text-white bg-cyan-600 hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-300';

/** Three steps from no wallet to ready to join. Each button does the real thing in the visitor's own wallet. */
export function GetWallet({ address, onConnect }: { address: Address | null; onConnect: (address: Address) => void }) {
  const [message, setMessage] = useState<{ step: number; text: string; bad: boolean } | null>(null);

  const run = (step: number, done: string, action: () => Promise<unknown>) => async () => {
    try {
      const result = await action();
      setMessage(result === false ? { step, text: 'Your wallet did not make the change.', bad: true } : { step, text: done, bad: false });
    } catch (err) {
      setMessage({ step, text: reason(err), bad: true });
    }
  };

  const says = (step: number) => (
    <p role="status" className={`mt-3 text-sm ${message?.bad ? 'text-red-300' : 'text-green-300'}`}>
      {message?.step === step ? message.text : ''}
    </p>
  );

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl">
      <h1 className="text-3xl font-bold text-white mb-8">Get a wallet</h1>
      <ol className="space-y-6">
        <li className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-2">1. Install one</h2>
          <p className="text-gray-300 mb-4">
            A wallet is a browser extension that holds your keys. Write the recovery words on paper. Nobody from here will ever ask for them.
          </p>
          {window.ethereum ? <p className="text-green-300">You already have a wallet in this browser.</p> : (
            <ul className="flex flex-wrap gap-3">
              {WALLETS.map(([name, href]) => (
                <li key={name}><a className={`${button} inline-block`} href={href} target="_blank" rel="noopener noreferrer">{name}</a></li>
              ))}
            </ul>
          )}
        </li>
        <li className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-2">2. Connect it</h2>
          {address ? <p className="text-gray-300 break-all">Connected as {address}</p> : (
            <button className={button} onClick={run(2, 'Connected.', async () => onConnect(await connect()))}>Connect wallet</button>
          )}
          {says(2)}
        </li>
        <li className="bg-[#112A45] border border-cyan-900/50 rounded-xl p-6">
          <h2 className="text-xl font-bold text-white mb-2">3. Add {CHAIN.name} and the REF token</h2>
          <p className="text-gray-300 mb-4">You pay for a membership in REF, and network fees in {CHAIN.nativeCurrency.symbol}.</p>
          <div className="flex flex-wrap gap-3">
            <button className={button} onClick={run(3, `Your wallet is on ${CHAIN.name}.`, switchChain)}>Switch to {CHAIN.name}</button>
            <button className={button} onClick={run(3, 'REF now shows in your wallet.', addTokenToWallet)}>Show REF in my wallet</button>
          </div>
          {says(3)}
        </li>
      </ol>
      {address && <Link to="/register" className="inline-block mt-8 text-cyan-300 underline">Join the Trading Lab</Link>}
    </div>
  );
}
