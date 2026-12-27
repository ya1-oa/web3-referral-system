import { BarChart2, BookOpen, TestTube, Users, Wallet } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import type { Address } from 'viem';
import { MobileMenu } from './MobileMenu';
import { WalletConnect } from './WalletConnect';

interface HeaderProps {
  address: Address | null;
  onConnect: (address: Address | null) => void;
}

const navigation = [
  { name: 'Get a wallet', href: '/getwallet', icon: Wallet },
  { name: 'Modules', href: '/modules', icon: BookOpen },
  { name: 'Updates', href: '/updates', icon: BarChart2 },
  { name: 'Your network', href: '/referrals', icon: Users },
];

export function Header({ address, onConnect }: HeaderProps) {
  const location = useLocation();

  return (
<header className="bg-[#112A45] border-b border-cyan-900/50">
  <div className="container mx-auto px-4">
    <div className="flex items-center justify-between h-16">
      {/* Logo - Far Left */}
      <div className="flex-shrink-0 flex items-center space-x-2">
        <TestTube className="w-8 h-8 text-cyan-400" />
        <span className="text-xl font-bold text-white">
          <Link to="/">Trading Lab</Link>
        </span>
      </div>

      {/* Navigation + Wallet - Far Right */}
      <div className="flex items-center justify-end flex-grow">
        {/* Desktop Navigation */}
        <nav className="hidden sm:flex items-center space-x-8">
          {navigation.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.name}
                to={item.href}
                aria-current={location.pathname === item.href ? 'page' : undefined}
                className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium text-gray-200 hover:text-white ${
                  location.pathname === item.href ? 'border-cyan-400' : 'border-transparent hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4 mr-2" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {/* Wallet Connect - Farthest Right */}
        <div className="flex items-center ml-8">
          <WalletConnect address={address} onConnect={onConnect} />
          <div className="ml-4 sm:hidden">
            <MobileMenu navigation={navigation} />
          </div>

        </div>
      </div>
    </div>
  </div>
</header>
  );
}