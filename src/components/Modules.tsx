import { Link } from 'react-router-dom';
import { Lock, Unlock } from 'lucide-react';
import { useModules } from '../ModuleContext';

const TIERS = { basic: 'Open to everyone', advanced: 'Members', pro: 'Members, professional' } as const;

export default function ModulesPage() {
  const { modules } = useModules();
  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <h1 className="text-3xl font-bold text-white">Courses</h1>
      {(Object.keys(TIERS) as (keyof typeof TIERS)[]).map((tier) => (
        <section key={tier}>
          <h2 className="text-xl font-semibold text-cyan-400 mb-4">{TIERS[tier]}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {modules.filter((module) => module.tier === tier).map((module) => (
              <Link
                key={module.id}
                to={module.locked ? '/register' : `/module/${module.id}`}
                className="block bg-[#112A45] border border-cyan-900/50 rounded-xl p-6 hover:border-cyan-500/60 focus:outline-none focus:ring-2 focus:ring-cyan-300"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="p-2 bg-cyan-500/10 rounded-lg">{module.icon}</span>
                  {module.locked ? <Lock className="w-5 h-5 text-gray-400" aria-hidden /> : <Unlock className="w-5 h-5 text-green-400" aria-hidden />}
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{module.title}</h3>
                <p className="text-gray-300 mb-4">{module.description}</p>
                <div className="h-2 bg-gray-700 rounded-full" aria-hidden>
                  <div className="h-full bg-cyan-400 rounded-full" style={{ width: `${module.progress}%` }} />
                </div>
                <p className="mt-3 flex items-center justify-between text-sm text-gray-400">
                  <span>{module.level}</span>
                  <span>{module.locked ? 'Join to open' : `${module.lessons.filter((lesson) => lesson.completed).length} of ${module.lessons.length} lessons`}</span>
                </p>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
