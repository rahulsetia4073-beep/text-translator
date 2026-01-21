
import React, { useState, useEffect } from 'react';
import { TranslationHistoryItem } from './types';
import { HISTORY_KEY, MAX_HISTORY_ITEMS } from './constants';
import Translator from './components/Translator';
import History from './components/History';
import { Globe, Languages, Github } from 'lucide-react';

const App: React.FC = () => {
  const [history, setHistory] = useState<TranslationHistoryItem[]>([]);
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<TranslationHistoryItem | null>(null);

  // Load history on mount
  useEffect(() => {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (stored) {
      try {
        setHistory(JSON.parse(stored));
      } catch (e) {
        console.error("Failed to parse history");
      }
    }
  }, []);

  const handleNewTranslation = (item: TranslationHistoryItem) => {
    setHistory(prev => {
      const updated = [item, ...prev].slice(0, MAX_HISTORY_ITEMS);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  };

  const handleSelectHistory = (item: TranslationHistoryItem) => {
    setSelectedHistoryItem(item);
    // Force re-render of translator by clearing and re-setting if needed
    // In this simple implementation, the Translator handles its own internal state,
    // so we just scroll to top or provide visual cues.
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 selection:bg-indigo-100">
      {/* Decorative background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none opacity-20">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-indigo-300 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 -right-24 w-80 h-80 bg-purple-300 rounded-full blur-[100px]" />
      </div>

      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-indigo-200 shadow-lg group-hover:scale-110 transition-transform">
              <Globe className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-gray-900 tracking-tight leading-none">
                Vibe<span className="text-indigo-600">Translator</span>
              </h1>
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">
                AI Powered Context
              </p>
            </div>
          </div>
          
          <nav className="flex items-center gap-6">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-100 rounded-full">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span className="text-[10px] font-bold text-gray-600 uppercase">System Ready</span>
            </div>
            <a href="#" className="text-gray-500 hover:text-indigo-600 transition-colors">
              <Github className="w-5 h-5" />
            </a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 py-8 sm:py-12 flex flex-col lg:flex-row gap-12 relative z-10">
        {/* Left Column: Translator */}
        <section className="flex-1 space-y-8">
          <div className="space-y-2">
            <h2 className="text-3xl font-black text-gray-900 tracking-tight flex items-center gap-3">
              <Languages className="w-8 h-8 text-indigo-600" />
              Instant Translation
            </h2>
            <p className="text-gray-500 font-medium">
              Transform your thoughts across languages with human-like precision.
            </p>
          </div>

          <div className="bg-white p-1 rounded-3xl shadow-xl shadow-indigo-100 border border-gray-100">
            <div className="p-6">
              <Translator 
                onNewTranslation={handleNewTranslation} 
                initialData={selectedHistoryItem || undefined}
                key={selectedHistoryItem?.id || 'new'}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4">
            <div className="bg-indigo-50/50 p-6 rounded-2xl border border-indigo-100">
              <h4 className="text-indigo-900 font-bold text-sm mb-1">Ultra Fast</h4>
              <p className="text-xs text-indigo-700/70 font-medium">Responses in milliseconds via Gemini 3 Flash.</p>
            </div>
            <div className="bg-purple-50/50 p-6 rounded-2xl border border-purple-100">
              <h4 className="text-purple-900 font-bold text-sm mb-1">High Accuracy</h4>
              <p className="text-xs text-purple-700/70 font-medium">Nuanced translations that preserve your context.</p>
            </div>
            <div className="bg-emerald-50/50 p-6 rounded-2xl border border-emerald-100">
              <h4 className="text-emerald-900 font-bold text-sm mb-1">Privacy First</h4>
              <p className="text-xs text-emerald-700/70 font-medium">History is stored locally on your device only.</p>
            </div>
          </div>
        </section>

        {/* Right Column: Sidebar */}
        <aside className="w-full lg:w-80 shrink-0 space-y-8">
          <History 
            history={history} 
            onSelect={handleSelectHistory} 
            onClear={clearHistory} 
          />
          
          <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-3xl p-8 text-white shadow-xl shadow-indigo-200 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
            <div className="relative z-10">
              <h3 className="text-xl font-bold mb-3 leading-tight">Going Global?</h3>
              <p className="text-white/80 text-sm font-medium mb-6 leading-relaxed">
                Unlock professional API features for businesses and developers.
              </p>
              <button className="w-full bg-white text-indigo-700 font-bold py-3 rounded-xl hover:bg-gray-50 transition-all text-sm active:scale-95 shadow-lg">
                Upgrade to Pro
              </button>
            </div>
          </div>
        </aside>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl mx-auto px-4 py-12 border-t border-gray-200 mt-12 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
        <p className="text-sm text-gray-400 font-medium">
          &copy; 2024 VibeTranslator. All rights reserved. Powered by Google Gemini.
        </p>
        <div className="flex items-center gap-6">
          <a href="#" className="text-xs font-bold text-gray-400 hover:text-indigo-600 uppercase tracking-widest transition-colors">Privacy</a>
          <a href="#" className="text-xs font-bold text-gray-400 hover:text-indigo-600 uppercase tracking-widest transition-colors">Terms</a>
          <a href="#" className="text-xs font-bold text-gray-400 hover:text-indigo-600 uppercase tracking-widest transition-colors">Help</a>
        </div>
      </footer>
    </div>
  );
};

export default App;
