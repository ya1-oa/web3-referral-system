import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Module } from './modulesData';

interface CourseModule extends Module {
  /** Share of lessons finished, 0 to 100. */
  progress: number;
  locked: boolean;
}

interface ModulesContextType {
  modules: CourseModule[];
  finishLesson: (moduleId: string, lessonId: string) => void;
}

const ModulesContext = createContext<ModulesContextType | undefined>(undefined);
const KEY = 'finished-lessons';

function saved(): string[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Finished lessons are kept in this browser. Courses above the basic tier open while a membership is live. */
export function ModulesProvider({ children, initialModules, member }: { children: ReactNode; initialModules: Module[]; member: boolean }) {
  const [finished, setFinished] = useState(saved);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(finished));
    } catch {
      // Private windows can refuse storage. Progress then lasts until the tab closes.
    }
  }, [finished]);

  const modules = initialModules.map((module) => {
    const lessons = module.lessons.map((lesson) => ({ ...lesson, completed: finished.includes(`${module.id}/${lesson.id}`) }));
    return {
      ...module,
      lessons,
      progress: Math.round((lessons.filter((lesson) => lesson.completed).length / lessons.length) * 100),
      locked: module.tier !== 'basic' && !member,
    };
  });

  const finishLesson = (moduleId: string, lessonId: string) =>
    setFinished((list) => [...new Set([...list, `${moduleId}/${lessonId}`])]);

  return <ModulesContext.Provider value={{ modules, finishLesson }}>{children}</ModulesContext.Provider>;
}

export const useModules = () => {
  const context = useContext(ModulesContext);
  if (context === undefined) throw new Error('useModules must be used within a ModulesProvider');
  return context;
};
