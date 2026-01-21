
import React from 'react';
import { TranslationHistoryItem } from '../types';
import { LANGUAGES } from '../constants';
import { Clock, Trash2, ChevronRight } from 'lucide-react';

interface HistoryProps {
  history: TranslationHistoryItem[];
  onSelect: (item: TranslationHistoryItem) => void;
  onClear: () => void;
}

const History: React.FC<HistoryProps> = ({ history, onSelect, onClear }) => {
  if (history.length === 0) {
    return (
      <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-300">
        <Clock className="w-8 h-8 text-gray-300 mx-auto mb-2" />
        <p className="text-sm text-gray-400">No recent translations</p>
      </div>
    );
  }

  const getLangName = (code: string) => LANGUAGES.find(l => l.code === code)?.name || code;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between px-1">
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
          <Clock className="w-4 h-4 text-indigo-500" />
          Recent History
        </h3>
        <button 
          onClick={onClear}
          className="text-xs font-medium text-red-500 hover:text-red-600 transition-colors flex items-center gap-1"
        >
          <Trash2 className="w-3 h-3" />
          Clear
        </button>
      </div>
      <div className="space-y-3">
        {history.map((item) => (
          <button
            key={item.id}
            onClick={() => onSelect(item)}
            className="w-full text-left bg-white p-4 rounded-xl border border-gray-100 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all group relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="text-[10px] font-bold text-indigo-500 bg-indigo-50 px-2 py-0.5 rounded-full uppercase">
                {getLangName(item.sourceLang)} → {getLangName(item.targetLang)}
              </span>
              <span className="text-[10px] text-gray-400">
                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <p className="text-sm text-gray-700 font-medium truncate pr-6">
              {item.sourceText}
            </p>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 group-hover:text-indigo-400 transition-colors">
              <ChevronRight className="w-4 h-4" />
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default History;
