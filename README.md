
# 🌐 VibeTranslator

VibeTranslator is an elegant, high-performance translation application built with **React 19**, **Tailwind CSS**, and powered by the **Google Gemini API** (`gemini-3-flash-preview`). It provides human-like precision with a focus on privacy and user experience.

---

## 🚀 Features

- **Real-time Translation**: Automatic translation triggered 500ms after user inactivity.
- **Intelligent Segmentation**: Uses `Intl.Segmenter` to break long texts into semantic sentences, improving translation accuracy and preventing context drift.
- **Language Detection**: Powered by Gemini to identify source languages automatically.
- **Privacy First**: Translation history is stored exclusively in your browser's `localStorage`.
- **High-Fidelity UI**: Mobile-responsive design with glassmorphism, pulse animations, and intuitive controls.
- **Instant Actions**: One-click copy-to-clipboard and language swapping.

---

## 🛠 Project Structure

```text
root/
├── components/
│   ├── Translator.tsx        # Core translation logic & real-time syncing
│   ├── History.tsx           # Recent translations sidebar
│   ├── LanguageSelector.tsx  # Customizable dropdown component
├── services/
│   └── geminiService.ts      # API integration & language detection
├── types.ts                  # TypeScript interfaces (Language, HistoryItem, etc.)
├── constants.tsx             # Configuration (Languages, Max Chars, Storage Keys)
├── App.tsx                   # Main layout and state management
├── index.tsx                 # Application entry point
└── index.html                # HTML template with Tailwind & Import Maps
```

---

## ⚙️ Setup & Installation

### 1. Prerequisites
- **Node.js**: Ensure you have Node.js installed.
- **API Key**: Access to the Google Gemini API.

### 2. Installation
```bash
# Clone the repository and install dependencies
npm install
```

### 3. Environment Variables
The application looks for keys in the following order:
1. `process.env.API_KEY`: Used for the primary Gemini API connection.
2. `REACT_APP_TRANSLATE_API_URL`: Fallback external API if Gemini is unavailable.
3. `REACT_APP_TRANSLATE_API_KEY`: Authorization key for the fallback API.

### 4. Running Locally
```bash
# Start the development server
npm run dev

# Build for production
npm run build
```

---

## 📘 Development Guidelines

### Translation Logic
- **Debouncing**: To prevent API rate limiting, translations are debounced by 500ms during typing.
- **Segmentation**: Large text blocks are split into sentences using `Intl.Segmenter` (granularity: 'sentence'). This ensures the AI maintains context and avoids truncation.
- **History Management**: To avoid cluttering history with partial translations while typing, a "History Debounce" of 3 seconds is implemented. Only stable, completed translations are committed to the sidebar.

### Coding Standards
- **Styling**: Use Tailwind CSS utility classes. Avoid custom CSS unless absolutely necessary (e.g., glassmorphism effects).
- **Icons**: Use `lucide-react` for consistent iconography.
- **State**: Keep component-specific state local to `Translator.tsx` and lift shared data (like History) to `App.tsx`.
- **Accessibility**: Ensure all inputs and buttons have descriptive `aria-label` or `title` attributes.

---

## 🛡 Privacy
VibeTranslator does not have a backend. All translation history is stored in the browser's `localStorage` via the `vibe_translator_history` key. Clearing your history in the UI or clearing browser data removes all traces of previous translations.

---

## 📄 License
© 2024 VibeTranslator. Built with ❤️ using Google Gemini.
