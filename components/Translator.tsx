
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { Copy, RotateCw, Send, AlertCircle, CheckCircle2, Sparkles, RefreshCw, Mic, MicOff, Info } from 'lucide-react';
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
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);
  
  const lastTranslatedTextRef = useRef('');
  const historyDebounceRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);

  const isNearLimit = sourceText.length >= MAX_CHARS - 100 && sourceText.length < MAX_CHARS;
  const isAtLimit = sourceText.length >= MAX_CHARS;

  /**
   * Chunks text using Intl.Segmenter for locale-aware accuracy. 
   */
  const segmentText = (text: string, lang: string): string[] => {
    const trimmedText = text.trim();
    if (!trimmedText) return [];
    try {
      const segmenter = new (Intl as any).Segmenter(lang === 'auto' ? undefined : lang, { 
        granularity: 'sentence' 
      });
      const segments = Array.from(segmenter.segment(trimmedText)) as { segment: string }[];
      return segments.map(s => s.segment.trim()).filter(s => s.length > 0);
    } catch (e) {
      const fallbackSegments = trimmedText.match(/[^.!?]+[.!?]*(\s+|$)/g);
      return fallbackSegments ? fallbackSegments.map(s => s.trim()).filter(s => s.length > 0) : [trimmedText];
    }
  };

  const handleTranslate = async (textToTranslate = sourceText, sLang = sourceLang, tLang = targetLang, skipHistory = false) => {
    const trimmed = textToTranslate.trim();
    if (!trimmed || trimmed === lastTranslatedTextRef.current) return;

    setIsTranslating(true);
    setError(null);

    try {
      const chunks = segmentText(trimmed, sLang);
      const translationPromises = chunks.map(chunk => translateText(chunk, sLang, tLang));
      const results = await Promise.all(translationPromises);
      
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        setError(errors[0].error || "Translation failed.");
      } else {
        const assembledText = results.map(r => r.text).join(' ');
        setTranslatedText(assembledText);
        lastTranslatedTextRef.current = trimmed;
        
        if (!skipHistory) {
          onNewTranslation({
            id: crypto.randomUUID(),
            sourceText: trimmed,
            translatedText: assembledText,
            sourceLang: sLang,
            targetLang: tLang,
            timestamp: Date.now(),
          });
        }
      }
    } catch (err) {
      setError("An error occurred during translation.");
    } finally {
      setIsTranslating(false);
    }
  };

  /**
   * Voice-to-Text Implementation using Web Speech API
   */
  const toggleListening = useCallback(() => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setError("Your browser does not support voice-to-text.");
      return;
    }

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = sourceLang === 'auto' ? 'en-US' : sourceLang;

      recognition.onresult = (event: any) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        if (finalTranscript) {
          setSourceText(prev => {
            const newText = prev.trim() ? `${prev.trim()} ${finalTranscript}` : finalTranscript;
            return newText.slice(0, MAX_CHARS);
          });
        }
      };

      recognition.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error === 'not-allowed') {
          setError("Microphone access denied. Please check your browser permissions.");
        } else {
          setError("Voice transcription failed. Please try again.");
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }

    try {
      recognitionRef.current.lang = sourceLang === 'auto' ? 'en-US' : sourceLang;
      recognitionRef.current.start();
      setIsListening(true);
      setError(null);
    } catch (e) {
      console.error('Failed to start recognition:', e);
      setIsListening(false);
    }
  }, [isListening, sourceLang]);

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

      handleTranslate(sourceText, currentSourceLang, targetLang, true);

      if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current);
      historyDebounceRef.current = setTimeout(() => {
        if (sourceText.trim() === lastTranslatedTextRef.current) {
          onNewTranslation({
            id: crypto.randomUUID(),
            sourceText: sourceText.trim(),
            translatedText: translatedText,
            sourceLang: currentSourceLang,
            targetLang: targetLang,
            timestamp: Date.now(),
          });
        }
      }, 3000);

    }, 500);

    return () => {
      clearTimeout(debounceTimer);
      if (historyDebounceRef.current) clearTimeout(historyDebounceRef.current);
    };
  }, [sourceText, sourceLang, targetLang, translatedText, onNewTranslation]);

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
    <div className="w-full flex flex-col gap-6" aria-busy={isTranslating}>
      <div className="flex flex-col sm:flex-row items-end gap-4">
        <div className="relative w-full">
          <LanguageSelector label="From" value={sourceLang} onChange={setSourceLang} />
          {isDetecting && (
            <div 
              className="absolute -bottom-5 left-1 flex items-center gap-1.5" 
              role="status" 
              aria-live="polite"
            >
              <Sparkles className="w-3 h-3 text-indigo-400 animate-pulse" aria-hidden="true" />
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-tighter">Detecting Language...</span>
            </div>
          )}
        </div>
        
        <button 
          onClick={handleSwap}
          disabled={sourceLang === 'auto'}
          className="hidden sm:flex bg-white border border-gray-200 p-3 rounded-full hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm shrink-0 mb-1"
          aria-label="Swap source and target languages"
          title="Swap Languages"
        >
          <RotateCw className="w-4 h-4 text-gray-500" aria-hidden="true" />
        </button>

        <LanguageSelector label="To" value={targetLang} onChange={setTargetLang} excludeAuto />
      </div>

      <div className="relative group mt-2">
        <textarea
          id="source-textarea"
          value={sourceText}
          onChange={(e) => setSourceText(e.target.value.slice(0, MAX_CHARS))}
          placeholder="Enter text or use voice to translate..."
          aria-label="Source text to translate"
          className={`w-full h-48 bg-white border border-gray-200 rounded-2xl p-6 text-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all resize-none shadow-sm group-hover:border-indigo-200 ${isListening ? 'ring-2 ring-red-400 border-red-200' : ''} ${isAtLimit ? 'border-red-400 focus:ring-red-400' : ''}`}
        />
        
        {/* Voice-to-Text Controls */}
        <div className="absolute top-4 right-6">
          <button
            onClick={toggleListening}
            aria-pressed={isListening}
            aria-label={isListening ? "Stop listening" : "Start voice transcription"}
            className={`p-3 rounded-xl transition-all shadow-sm ${
              isListening 
                ? 'bg-red-500 text-white animate-pulse shadow-red-200 shadow-lg' 
                : 'bg-gray-50 text-gray-400 hover:text-indigo-600 hover:bg-white border border-transparent hover:border-indigo-100'
            }`}
            title={isListening ? "Stop listening" : "Start voice transcription"}
          >
            {isListening ? <MicOff className="w-5 h-5" aria-hidden="true" /> : <Mic className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>

        <div className="absolute bottom-4 right-6 flex flex-col items-end gap-2">
          {/* Character Warning/Error Labels */}
          <div className="flex items-center gap-2" role="status" aria-live="polite">
            {isNearLimit && !isAtLimit && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-600 uppercase tracking-tight bg-amber-50 px-2 py-0.5 rounded-full border border-amber-100 animate-pulse">
                <Info className="w-3 h-3" />
                Approaching limit
              </span>
            )}
            {isAtLimit && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-red-600 uppercase tracking-tight bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
                <AlertCircle className="w-3 h-3" />
                Limit reached
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <span 
              className={`text-xs font-bold transition-all px-2 py-0.5 rounded-md ${
                isAtLimit 
                  ? 'text-red-600 bg-red-50' 
                  : isNearLimit 
                  ? 'text-amber-600 bg-amber-50' 
                  : 'text-gray-400'
              }`}
              aria-live="polite"
            >
              <span className="sr-only">Character count:</span>
              {sourceText.length}/{MAX_CHARS}
            </span>
            <button
              onClick={() => handleTranslate()}
              disabled={isTranslating || !sourceText.trim()}
              aria-label="Translate text"
              className={`flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold transition-all shadow-lg ${
                isTranslating || !sourceText.trim()
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-indigo-600 text-white hover:bg-indigo-700 hover:scale-105 active:scale-95'
              }`}
            >
              {isTranslating ? <RefreshCw className="w-4 h-4 animate-spin" aria-hidden="true" /> : <Send className="w-4 h-4" aria-hidden="true" />}
              Translate
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div 
          role="alert" 
          className="flex items-center gap-3 bg-red-50 border border-red-100 text-red-600 px-5 py-4 rounded-xl animate-in fade-in slide-in-from-top-2 duration-300"
        >
          <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      <div className="relative">
        <div 
          id="translated-text-container"
          aria-label="Translated text output"
          aria-live="polite"
          className={`w-full min-h-[12rem] bg-indigo-50/30 border border-indigo-100 rounded-2xl p-6 transition-all relative overflow-hidden ${translatedText ? 'opacity-100' : 'opacity-40'} ${isTranslating ? 'animate-pulse' : ''}`}
        >
          <p className={`text-lg leading-relaxed ${translatedText ? 'text-gray-800' : 'text-gray-400 italic'}`}>
            {translatedText || 'Translation will appear here...'}
          </p>
          
          {isTranslating && (
            <div 
              className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-sm border border-indigo-100 px-3 py-1 rounded-full shadow-sm flex items-center gap-2 animate-in fade-in duration-300"
              role="status"
            >
              <RefreshCw className="w-3 h-3 text-indigo-500 animate-spin" aria-hidden="true" />
              <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Syncing</span>
            </div>
          )}
        </div>
        
        {translatedText && (
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              onClick={handleCopy}
              aria-label="Copy translated text to clipboard"
              className="p-3 bg-white/80 backdrop-blur border border-gray-100 rounded-xl hover:bg-white hover:shadow-md transition-all text-gray-500 hover:text-indigo-600 relative group"
              title="Copy to clipboard"
            >
              {copyFeedback ? <CheckCircle2 className="w-4 h-4 text-green-500" aria-hidden="true" /> : <Copy className="w-4 h-4" aria-hidden="true" />}
              {copyFeedback && (
                <span 
                  role="status"
                  className="absolute -top-10 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap"
                >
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
