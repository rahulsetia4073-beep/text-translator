
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Copy, RotateCw, Send, AlertCircle, CheckCircle2, Sparkles } from 'lucide-react';
import LanguageSelector from './LanguageSelector';
import { MAX_CHARS, LANGUAGES } from '../constants';
import { translateText, detectLanguage } from '../services/geminiService';
import { TranslationHistoryItem } from '../types';

interface TranslatorProps {
  onNewTranslation: (item: TranslationHistoryItem) => void;
  initialData?: Partial<TranslationHistoryItem>;
}

const Translator: React.FC<TranslatorProps> = ({ onNewTranslation, initialData }) => {
  const [sourceText, setSourceText] = useState(initialData?.sourceText || '');
  const [translatedText, setTranslatedText] = useState(initialData?.translatedText || '');
  const [sourceLang, setSourceLang] = useState(initialData?.sourceLang || 'auto');
  const [targetLang, setTargetLang] = useState(initialData?.targetLang || 'es');
  const [isTranslating, setIsTranslating] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  
  const lastTranslatedTextRef = useRef('');

  /**
   * Sentence Segmentation Logic:
   * To improve translation quality for longer texts, the input is segmented into individual 
   * sentences using a regex that identifies sentence-ending punctuation (. ! ?). 
   * Each segment is processed individually (or in parallel batches) to ensure the AI 
   * maintains high fidelity for specific phrases. Finally, the translated segments are 
   * reassembled into the final output. This prevents 'context drift' or truncation that 
   * can occasionally occur when processing extremely long single blocks of text.
   */
  const segmentText = (text: string): string[] => {
    // Regex matches text ending with . ! or ? followed by whitespace or end of string.
    // It filters out empty segments.
    return text.match(/[^.!?]+[.!?]*\s*/g) || [text];
  };

  const handleTranslate = async (textToTranslate = sourceText, sLang = sourceLang, tLang = targetLang) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed || trimmed === lastTranslatedTextRef.current) return;

    setIsTranslating(true);
    setError(null);

    try {
      const sentences = segmentText(trimmed);
      
      // For short texts (1 sentence), we do a single call.
      // For longer texts, we process segments in parallel to optimize speed and accuracy.
      const translationPromises = sentences.map(sentence => 
        translateText(sentence.trim(), sLang, tLang)
      );

      const results = await Promise.all(translationPromises);
      
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        setError(errors[0].error || "One or more segments failed to translate.");
      } else {
        const assembledText = results.map(r => r.text).join(' ');
        setTranslatedText(assembledText);
        lastTranslatedTextRef.current = trimmed;
        
        const historyItem: TranslationHistoryItem = {
          id: crypto.randomUUID(),
          sourceText: trimmed,
          translatedText: assembledText,
          sourceLang: sLang,
          targetLang: tLang,
          timestamp: Date.now(),
        };
        onNewTranslation(historyItem);
      }
    } catch (err) {
      setError("An unexpected error occurred during segmentation or translation.");
    } finally {
      setIsTranslating(false);
    }
  };

  useEffect(() => {
    if (!sourceText.trim()) {
      setTranslatedText('');
      return;
    }

    const debounceTimer = setTimeout(async () => {
      let currentSourceLang = sourceLang;

      if (sourceLang === 'auto' && sourceText.length > 5) {
        setIsDetecting(true);
        const detected = await detectLanguage(sourceText);
        setIsDetecting(false);
        
        if (detected) {
          const exists = LANGUAGES.find(l => l.code === detected);
          if (exists) {
            setSourceLang(detected);
            currentSourceLang = detected;
          }
        }
      }

      handleTranslate(sourceText, currentSourceLang, targetLang);
    }, 600);

    return () => clearTimeout(debounceTimer);
  }, [sourceText, sourceLang, targetLang]);

  const handleCopy = useCallback(() => {
    if (!translatedText) return;
    navigator.clipboard.writeText(translatedText);
    setCopyFeedback(true);
    setTimeout(() => setCopyFeedback(false), 2000);
  }, [translatedText]);

  const handleSwap = () => {
    if (sourceLang === 'auto') return;
    const tempLang = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(tempLang);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  return (
    <div className="w-full flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div className="relative w-full">
          <LanguageSelector 
            label="From" 
            value={sourceLang} 
            onChange={setSourceLang} 
          />
          {isDetecting && (
            <div className="absolute -bottom-5 left-1 flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" />
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-tighter">Detecting...</span>
            </div>
          )}
        </div>
        
        <button 
          onClick={handleSwap}
          disabled={sourceLang === 'auto'}
          className="hidden sm:flex bg-white border border-gray-200 p-3 rounded-full hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm shrink-0 mb-1"
          title="Swap Languages"
        >
          <RotateCw className="w-4 h-4 text-gray-500" />
        </button>

        <LanguageSelector 
          label="To" 
          value={targetLang} 
          onChange={setTargetLang} 
          excludeAuto 
        />
      </div>

      <div className="relative group mt-2">
        <textarea
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value.slice(0, MAX_CHARS))}
          placeholder="Enter text to translate..."
          className="w-full h-48 bg-white border border-gray-200 rounded-2xl p-6 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none shadow-sm group-hover:border-indigo-200"
          aria-label="Source text"
        />
        <div className="absolute bottom-4 right-6 flex items-center gap-4">
          <span className={`text-xs font-medium ${sourceText.length >= MAX_CHARS ? 'text-red-500' : 'text-gray-400'}`}>
            {sourceText.length}/{MAX_CHARS}
          </span>
          <button
            onClick={() => handleTranslate()}
            disabled={isTranslating || !sourceText.trim()}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg ${
              isTranslating || !sourceText.trim()
                ? 'bg-gray-100 text-gray-400 cursor-not-allowed shadow-none'
                : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95'
            }`}
          >
            {isTranslating ? (
              <RotateCw className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
            Translate
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 bg-red-50 border border-red-100 text-red-600 px-5 py-4 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="relative">
        <div className={`w-full min-h-[12rem] bg-indigo-50/30 border border-indigo-100 rounded-2xl p-6 transition-all ${translatedText ? 'opacity-100' : 'opacity-40'}`}>
          <p className={`text-lg leading-relaxed ${translatedText ? 'text-gray-800' : 'text-gray-400 italic'}`}>
            {translatedText || 'Translation will appear here...'}
          </p>
          {isTranslating && !translatedText && (
            <div className="absolute inset-0 flex items-center justify-center">
              <RotateCw className="w-8 h-8 text-indigo-300 animate-spin" />
            </div>
          )}
        </div>
        
        {translatedText && (
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="p-3 bg-white/80 backdrop-blur border border-gray-100 rounded-xl hover:bg-white hover:shadow-md transition-all text-gray-500 hover:text-indigo-600 relative group"
              title="Copy to clipboard"
            >
              {copyFeedback ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copyFeedback && (
                <span className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap">
                  Copied!
                </span>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Translator;
