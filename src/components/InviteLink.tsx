import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { Address } from 'viem';
import { inviteLink } from '../lib/invite';

/** The member's own link. Anyone who opens it joins with this member as the person who invited them. */
export function InviteLink({ address }: { address: Address }) {
  const [copied, setCopied] = useState(false);
  const link = inviteLink(address);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      (document.getElementById('invite-link') as HTMLInputElement).select();
    }
  };

  return (
    <div>
      <label htmlFor="invite-link" className="block text-sm font-medium text-gray-300 mb-1">Your invite link</label>
      <div className="flex items-center gap-2">
        <input
          id="invite-link"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          className="flex-1 min-w-0 rounded-lg border border-cyan-900/30 bg-[#0A1929] text-gray-300 px-3 py-2 text-sm"
        />
        <button
          onClick={copy}
          className="inline-flex items-center px-3 py-2 text-sm font-medium rounded-lg text-white bg-cyan-600 hover:bg-cyan-500 focus:outline-none focus:ring-2 focus:ring-cyan-300"
        >
          {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
          <span role="status">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
    </div>
  );
}
