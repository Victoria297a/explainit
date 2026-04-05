# Explain It Like I'm Dumb

Paste complex text and get a simplified explanation instantly, without judgment.

## What This App Does

- Difficulty levels: ELI5, Student, Expert
- Domain modes: General, Legal, Academic, Finance
- Output languages: English, Bulgarian, German
- AI providers: Local (offline), Gemini, BGgpt
- Summarization plus practical example output
- Explain this paragraph tool: scan input into paragraph cards, then explain any one paragraph in one tap
- Mobile quick flow: PWA install support, share-target support, and quick-paste mode

## Project Files

- index.html: app layout and controls
- styles.css: visual design and responsive behavior
- app.js: explanation engine and interactions
- server.js: secure AI proxy (Gemini and BGgpt)
- manifest.webmanifest: install/share/shortcut config
- sw.js: offline caching for installed app behavior
- icons/icon.svg: app icon

## Run Locally

Use the Node server so API keys stay on the backend.

1. Install dependencies:

```powershell
npm install
```

2. Create environment file:

```powershell
copy .env.example .env
```

3. Edit .env and add your keys.

4. Start app:

```powershell
npm start
```

5. Open:

http://localhost:8080

## How To Use

1. Paste text into the input area.
2. Choose provider, difficulty level, domain mode, and output language.
3. Click Explain Full Text.
4. Optional: click Find Paragraphs and use Explain Paragraph buttons for paragraph-level simplification.

## AI Provider Setup

### Gemini

1. Add GEMINI_API_KEY in .env.
2. Optional: set GEMINI_MODEL.
3. In app UI, pick Gemini provider.
4. Optional: set per-request model override in AI Settings.

### BGgpt

1. Add BGGPT_API_KEY in .env.
2. Optional: set BGGPT_ENDPOINT and BGGPT_MODEL.
3. In app UI, pick BGgpt provider.
4. Optional: set per-request model override in AI Settings.

### Important Notes

- API keys are never sent from browser inputs anymore.
- API keys are stored server-side in environment variables.
- If a provider call fails, the app automatically falls back to local offline mode.

## Phone Setup (Quick Action / Control Center Style)

### Install As App (PWA)

1. Open the hosted app URL in your phone browser.
2. Use Add to Home Screen / Install App.
3. Launch the installed app and use Paste + Explain.

### Share Selected Text Into The App

The manifest includes a share target, so on compatible mobile browsers you can:

1. Highlight text in another app/browser.
2. Tap Share.
3. Choose ExplainIt.
4. The app opens with shared text preloaded and explained.

### iPhone Control Center Shortcut

For a control-center tap flow on iPhone:

1. Open Shortcuts and create a new shortcut.
2. Add action Open URLs.
3. Set URL to your hosted app, for example:
	- https://your-domain.com/?quickPaste=1
4. Add this shortcut to Control Center.
5. Tap shortcut, then tap Paste + Explain inside the app.

This is the closest practical control-center behavior while keeping privacy and zero-judgment UX.

## Notes

- The current explanation engine is local and rule-based for immediate use.
- You can later swap in an API-backed model while keeping the same UI and flow.