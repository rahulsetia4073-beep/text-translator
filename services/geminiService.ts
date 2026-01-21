
import { GoogleGenAI } from "@google/genai";
import { TranslationResult } from "../types";

/**
 * Detects the language of the provided text using Gemini.
 * Returns the ISO 639-1 language code (e.g., 'en', 'es', 'fr').
 */
export async function detectLanguage(text: string): Promise<string | null> {
  const apiKey = process.env.API_KEY;
  if (!apiKey || text.trim().length < 3) return null;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `Task: Detect the language of the following text.
    Return ONLY the ISO 639-1 two-letter language code (e.g., 'en', 'es', 'fr', 'ja', 'zh').
    If ambiguous, return the most likely one.
    Text: "${text.substring(0, 100)}"`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
      config: {
        temperature: 0, // High precision for detection
      }
    });

    const code = response.text?.trim().toLowerCase();
    return code && code.length <= 5 ? code : null;
  } catch (error) {
    console.error("Language detection error:", error);
    return null;
  }
}

/**
 * Performs translation using either Gemini API or external fallback.
 */
export async function translateText(
  text: string,
  sourceLang: string,
  targetLang: string
): Promise<TranslationResult> {
  const apiKey = process.env.API_KEY;
  const fallbackUrl = (window as any).REACT_APP_TRANSLATE_API_URL;
  const fallbackKey = (window as any).REACT_APP_TRANSLATE_API_KEY;

  if (apiKey) {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const sourceLabel = sourceLang === 'auto' ? 'automatically detect the language' : `the source language is ${sourceLang}`;
      
      const prompt = `Translate the following text into ${targetLang}. 
      Context: ${sourceLabel}.
      Constraint: Provide ONLY the translated text. No intros, no outros, no quotes.
      
      Text to translate:
      """
      ${text}
      """`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          temperature: 0.2,
          topP: 1,
        }
      });

      const translated = response.text?.trim();
      if (!translated) {
        throw new Error("Received empty response from AI");
      }
      return { text: translated };
    } catch (error) {
      console.error("Gemini translation error:", error);
      return { text: '', error: error instanceof Error ? error.message : "AI translation failed." };
    }
  }

  if (fallbackUrl) {
    try {
      const response = await fetch(fallbackUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${fallbackKey}`
        },
        body: JSON.stringify({ text, sourceLang, targetLang })
      });

      if (!response.ok) throw new Error("Fallback API request failed");
      
      const data = await response.json();
      return { text: data.translatedText || data.text };
    } catch (error) {
      console.error("Fallback API error:", error);
      return { text: '', error: "Fallback API failed." };
    }
  }

  return { text: '', error: "No translation service available." };
}
