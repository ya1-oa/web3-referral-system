import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useModules } from '../ModuleContext';

/** Remounted for each course, so a new course always opens on its first unfinished lesson. */
export default function ModuleRoute() {
  const { moduleId } = useParams();
  return <ModuleViewer key={moduleId} moduleId={moduleId} />;
}

function ModuleViewer({ moduleId }: { moduleId: string | undefined }) {
  const { modules, finishLesson } = useModules();
  const module = modules.find((m) => m.id === moduleId);
  const [index, setIndex] = useState(() => Math.max(0, module?.lessons.findIndex((lesson) => !lesson.completed) ?? 0));

  if (!module) return <Navigate to="/modules" replace />;
  if (module.locked) return <Navigate to="/register" replace />;

  const lesson = module.lessons[index];
  const last = index === module.lessons.length - 1;
  const next = modules[modules.indexOf(module) + 1];
  const button = 'inline-block px-4 py-2 rounded font-medium focus:outline-none focus:ring-2 focus:ring-cyan-300';

  return (
    <div className="container mx-auto px-4 py-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
      <article className="lg:col-span-2">
        <p className="text-cyan-400">{module.title}</p>
        <h1 className="text-3xl font-bold text-white mt-1 mb-6">{lesson.title}</h1>
        <div className="space-y-5 text-lg leading-relaxed text-gray-200 max-w-prose">
          {lesson.notes.map((note) => <p key={note}>{note}</p>)}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {!last && (
            <button className={`${button} bg-cyan-700 text-white hover:bg-cyan-600`} onClick={() => { finishLesson(module.id, lesson.id); setIndex(index + 1); }}>
              Done, next lesson
            </button>
          )}
          {last && !lesson.completed && (
            <button className={`${button} bg-cyan-700 text-white hover:bg-cyan-600`} onClick={() => finishLesson(module.id, lesson.id)}>
              Finish the course
            </button>
          )}
          {last && lesson.completed && (
            <Link className={`${button} bg-cyan-700 text-white hover:bg-cyan-600`} to={next && !next.locked ? `/module/${next.id}` : '/modules'}>
              {next && !next.locked ? `Next: ${next.title}` : 'All courses'}
            </Link>
          )}
          {index > 0 && <button className={`${button} text-gray-200 hover:text-white`} onClick={() => setIndex(index - 1)}>Previous lesson</button>}
        </div>
      </article>
      <nav aria-label="Lessons" className="space-y-3">
        {module.lessons.map((item, i) => (
          <button
            key={item.id}
            onClick={() => setIndex(i)}
            aria-current={i === index ? 'step' : undefined}
            className={`w-full text-left p-4 rounded-lg flex items-center gap-3 text-white focus:outline-none focus:ring-2 focus:ring-cyan-300 ${i === index ? 'bg-cyan-900' : 'bg-[#1A3A5A] hover:bg-[#1E425F]'}`}
          >
            <span className={`w-8 h-8 shrink-0 rounded-full grid place-items-center ${item.completed ? 'bg-green-700' : 'bg-gray-600'}`}>{item.completed ? '✓' : i + 1}</span>
            {item.title}
          </button>
        ))}
        <Link to="/modules" className="block pt-3 text-cyan-300 hover:text-cyan-200">All courses</Link>
      </nav>
    </div>
  );
}
