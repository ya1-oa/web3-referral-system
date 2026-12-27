import { Link } from 'react-router-dom';
import { TestTube } from 'lucide-react';

/** The front page. `member` is null until a wallet is connected. */
export function ReferralDashboard({ member }: { member: boolean | null }) {
  const [to, label] = member === null ? ['/getwallet', 'Get started'] : member ? ['/referrals', 'See your network'] : ['/register', 'Join'];
  return (
    <div className="py-20 overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="max-w-3xl">
          <div className="flex items-center space-x-3 mb-6">
            <TestTube className="w-8 h-8 text-cyan-400" />
            <span className="text-cyan-400 font-mono">TRADING LAB</span>
          </div>
          <h1 className="text-5xl font-bold text-white mb-6">
            Scientific Trading Analysis & Research Center
          </h1>
          <p className="text-xl text-gray-300 mb-8">
            Apply scientific methods to trading. Test hypotheses, analyze data, and develop proven strategies.
          </p>
          <Link to={to} className="inline-block px-6 py-3 rounded-lg font-medium text-white bg-cyan-600 hover:bg-cyan-500">{label}</Link>
        </div>
      </div>
    <div className="top-0 right-0 w-1/3 h-full opacity-5">
      <TestTube className="w-full h-full text-cyan-400" />
    </div>
  </div>
  )
}
