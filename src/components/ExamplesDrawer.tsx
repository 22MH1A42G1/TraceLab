import { useState } from 'react';
import { BookOpen, X } from 'lucide-react';
import { ALGORITHM_EXAMPLES } from '../shared/examples';
import { LANGUAGE_META, type AlgorithmExample, type Language } from '../shared/types';

interface ExamplesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeLanguage: Language;
  onSelectExample: (example: AlgorithmExample) => void;
}

const LANGUAGES: Array<'all' | Language> = ['all', 'python', 'javascript', 'cpp'];

export function ExamplesDrawer({
  isOpen,
  onClose,
  activeLanguage,
  onSelectExample,
}: ExamplesDrawerProps) {
  const [filterLang, setFilterLang] = useState<'all' | Language>(activeLanguage);

  if (!isOpen) return null;

  const filtered =
    filterLang === 'all'
      ? ALGORITHM_EXAMPLES
      : ALGORITHM_EXAMPLES.filter((e) => e.language === filterLang);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="examples-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 id="examples-dialog-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Algorithm Examples
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close examples library"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-md bg-slate-100 dark:bg-slate-900">
            {LANGUAGES.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setFilterLang(lang)}
                className={`px-3 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  filterLang === lang
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {lang === 'all' ? 'All Languages' : LANGUAGE_META[lang].label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filtered.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => {
                onSelectExample(example);
                onClose();
              }}
              className="text-left p-4 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 hover:border-blue-500 dark:hover:border-blue-400 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors cursor-pointer flex flex-col gap-1.5"
            >
              <div className="text-xs text-slate-500 dark:text-slate-400">
                <span>{LANGUAGE_META[example.language].label}</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{example.category}</span>
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {example.title}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {example.description}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
