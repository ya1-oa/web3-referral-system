import { useEffect, useState, type ReactNode } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { getAddress, type Address } from 'viem';
import { GetWallet } from './components/GetWallet';
import { Header } from './components/Header';
import ModulesViewer from './components/ModuleViewer';
import ModulesPage from './components/Modules';
import { Notice } from './components/Notice';
import { ReferralDashboard } from './components/ReferralDashboard';
import { ReferralRegistration } from './components/ReferralRegistration';
import { ReferralStats } from './components/ReferralStats';
import { Settings } from './components/Settings';
import { SubscriptionPage } from './components/SubscriptionPage';
import { TradingUpdates } from './components/TradingUpdates';
import { useUserStats } from './lib/web3/hooks';
import type { UserStats } from './lib/web3/types';
import { ModulesProvider } from './ModuleContext';
import { modules as initialModules } from './modulesData';

function App() {
  const [address, setAddress] = useState<Address | null>(null);
  const { data: stats, loading, error, refresh } = useUserStats(address);

  // Follow the wallet when the person picks another account in it, so we never show one and charge another.
  useEffect(() => {
    if (!address || !window.ethereum) return;
    const provider = window.ethereum;
    const follow = ([next]: Address[]) => setAddress(next ? getAddress(next) : null);
    provider.on('accountsChanged', follow);
    return () => provider.removeListener('accountsChanged', follow);
  }, [address]);

  /** Pages that need a connected wallet and what the contract knows about it. */
  const withWallet = (page: (address: Address, stats: UserStats) => ReactNode) => {
    if (!address) return <Notice>Connect your wallet to see this page. <Link className="underline" to="/getwallet">Need a wallet?</Link></Notice>;
    if (loading) return <Notice>Reading from the blockchain…</Notice>;
    if (error || !stats) return <Notice bad>The network did not answer. Check your connection and reload.</Notice>;
    return page(address, stats);
  };

  return (
    <div className="min-h-screen bg-[#0A1929] bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2MCIgaGVpZ2h0PSI2MCI+CiAgPHBhdGggZD0iTTAgMGg2MHY2MEgweiIgZmlsbD0ibm9uZSIvPgogIDxwYXRoIGQ9Ik0zMCAzMG0tMjggMGEyOCAyOCAwIDEgMCA1NiAwYTI4IDI4IDAgMSAwLTU2IDB6IiBzdHJva2U9IiMxMTJBNDUiIGZpbGw9Im5vbmUiLz4KPC9zdmc+')] bg-repeat">
      <Header address={address} onConnect={setAddress} />
      <main>
        <ModulesProvider initialModules={initialModules} member={stats?.isSubscribed ?? false}>
          <Routes>
            <Route path="/" element={<ReferralDashboard member={stats ? stats.isRegistered : null} />} />
            <Route path="/register" element={withWallet((a, s) => <ReferralRegistration address={a} stats={s} onJoined={refresh} />)} />
            <Route path="/subscription" element={withWallet((a, s) => <SubscriptionPage address={a} stats={s} />)} />
            <Route path="/referrals" element={withWallet((a, s) => <ReferralStats address={a} stats={s} />)} />
            <Route path="/settings" element={withWallet((a, s) => <Settings address={a} stats={s} onDisconnect={() => setAddress(null)} />)} />
            <Route path="/updates" element={<TradingUpdates />} />
            <Route path="/modules" element={<ModulesPage />} />
            <Route path="/module/:moduleId" element={<ModulesViewer />} />
            <Route path="/getwallet" element={<GetWallet address={address} onConnect={setAddress} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ModulesProvider>
      </main>
    </div>
  );
}

export default App;
