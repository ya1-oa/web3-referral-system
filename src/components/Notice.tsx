import type { ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';

/** One message in the middle of the page. */
export function Notice({ children, bad = false }: { children: ReactNode; bad?: boolean }) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div
        role={bad ? 'alert' : 'status'}
        className={`flex items-center space-x-2 rounded-lg border p-4 ${
          bad ? 'bg-red-900/20 border-red-500/50 text-red-300' : 'bg-[#112A45] border-cyan-900/50 text-gray-200'
        }`}
      >
        {bad && <AlertCircle className="w-5 h-5 flex-shrink-0" />}
        <span>{children}</span>
      </div>
    </div>
  );
}
