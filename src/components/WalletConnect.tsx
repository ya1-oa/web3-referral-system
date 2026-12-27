import { useState } from 'react';
import { CreditCard, LogOut, Settings, User, Users, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Address } from 'viem';
import { connect } from '../lib/web3/contract';
import { reason, shortenAddress } from '../lib/web3/utils';

interface WalletConnectProps {
  address: Address | null;
  onConnect: (address: Address | null) => void;
}

const menuItems = [
  { name: 'Membership', href: '/subscription', icon: CreditCard },
  { name: 'Your network', href: '/referrals', icon: Users },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export function WalletConnect({ address, onConnect }: WalletConnectProps) {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const connectWallet = async () => {
    setLoading(true);
    setError(null);
    try {
      onConnect(await connect());
    } catch (err) {
      setError(reason(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      {address ? (
        <div>
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label="Your account"
            aria-expanded={isMenuOpen}
            className="p-2 rounded-lg hover:bg-cyan-800/50 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400"
          >
            <User className="w-6 h-6 text-gray-300" />
          </button>

          {/* Dropdown Menu */}
          {isMenuOpen && (
            <div className="absolute right-0 mt-2 w-48 rounded-md shadow-lg bg-[#1A365D] ring-1 ring-black ring-opacity-5 z-50">
              <div className="py-1" role="menu" aria-orientation="vertical">
                {/* Wallet Address */}
                <div className="px-4 py-2 text-sm text-gray-300 border-b border-cyan-900/50">
                  {shortenAddress(address)}
                </div>

                {/* Menu Items */}
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      className="flex items-center px-4 py-2 text-sm text-gray-300 hover:bg-cyan-800/50 transition-colors"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <Icon className="mr-3 h-5 w-5" />
                      {item.name}
                    </Link>
                  );
                })}

                {/* Logout Option */}
                <button
                  className="w-full flex items-center px-4 py-2 text-sm text-red-400 hover:bg-cyan-800/50 transition-colors"
                  onClick={() => {
                    onConnect(null);
                    setIsMenuOpen(false);
                  }}
                >
                  <LogOut className="mr-3 h-5 w-5" />
                  Disconnect
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={connectWallet}
          disabled={loading}
          className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium ${
            loading
              ? 'bg-cyan-600 cursor-not-allowed'
              : 'bg-cyan-500 hover:bg-cyan-400'
          } text-white transition-colors`}
        >
          <Wallet className="w-5 h-5" />
          <span>{loading ? 'Connecting...' : 'Connect Wallet'}</span>
        </button>
      )}
      
      {error && (
        <div className="absolute right-0 mt-2 w-48 px-4 py-2 text-sm text-red-400 bg-[#1A365D] rounded-md shadow-lg">
          {error}
        </div>
      )}
    </div>
  );
}