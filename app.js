const sourceText = document.querySelector("#sourceText");
const result = document.querySelector("#result");
const statusNode = document.querySelector("#status");
const difficultySelect = document.querySelector("#difficulty");
const domainSelect = document.querySelector("#domain");
const languageSelect = document.querySelector("#language");
const providerSelect = document.querySelector("#provider");
const paragraphList = document.querySelector("#paragraphList");
const modelInput = document.querySelector("#model");

const STORAGE_KEYS = {
  provider: "explainit.provider",
  language: "explainit.language",
  model: "explainit.model"
};

const replacementsByDomain = {
  general: {
    concept: "idea",
    utilize: "use",
    approximately: "about",
    objective: "goal"
  },
  legal: {
    plaintiff: "person who started the case",
    defendant: "person being accused or sued",
    jurisdiction: "which court has power",
    liability: "legal responsibility",
    indemnify: "pay for someone else's loss",
    litigation: "court fight"
  },
  academic: {
    hypothesis: "main guess",
    methodology: "how the study was done",
    empirical: "based on real evidence",
    synthesis: "combining ideas",
    paradigm: "standard way of thinking"
  },
  finance: {
    liquidity: "how quickly something can be turned into cash",
    diversification: "spreading money across different investments",
    depreciation: "losing value over time",
    leverage: "using borrowed money",
    equity: "ownership value"
  }
};

const languageNames = {
  en: "English",
  bg: "Bulgarian",
  de: "German"
};

function setStatus(message) {
  statusNode.textContent = message;
}

function getInput() {
  return sourceText.value.trim();
}

function splitIntoSentences(text) {
  return text
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);
}

function replaceDomainTerms(text, domain) {
  const map = replacementsByDomain[domain] || {};
  let output = text;
  for (const [word, replacement] of Object.entries(map)) {
    const pattern = new RegExp(`\\b${word}\\b`, "gi");
    output = output.replace(pattern, replacement);
  }
  return output;
}

function scoreSentences(sentences) {
  const weights = new Map();
  for (const sentence of sentences) {
    for (const word of sentence.toLowerCase().match(/[a-z]{4,}/g) || []) {
      weights.set(word, (weights.get(word) || 0) + 1);
    }
  }

  return sentences
    .map((sentence) => {
      const score = (sentence.toLowerCase().match(/[a-z]{4,}/g) || []).reduce((sum, word) => sum + (weights.get(word) || 0), 0);
      return { sentence, score };
    })
    .sort((a, b) => b.score - a.score);
}

function summarize(text, maxSentences) {
  const sentences = splitIntoSentences(text);
  if (sentences.length <= maxSentences) {
    return sentences.join(" ");
  }

  const top = scoreSentences(sentences)
    .slice(0, maxSentences)
    .map((entry) => entry.sentence);

  return top.join(" ");
}

function sentenceCase(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function buildLevelExplanation(text, difficulty, domain) {
  const summaryLength = difficulty === "eli5" ? 2 : difficulty === "student" ? 3 : 4;
  const summarized = summarize(text, summaryLength);
  const simplified = replaceDomainTerms(summarized, domain);

  const examples = {
    legal: "Example: Think of a school rulebook. If someone breaks a rule, the rulebook says who decides and what happens.",
    academic: "Example: Like a science class project, you start with a question, test it, then explain what the evidence shows.",
    finance: "Example: Like managing pocket money, you decide where to save, spend, or spread risk.",
    general: "Example: It is like translating a long instruction manual into short steps you can follow quickly."
  };

  if (difficulty === "eli5") {
    return [
      "Simple idea:",
      sentenceCase(simplified),
      "",
      "Why it matters:",
      "This helps you understand the main point without complex words.",
      "",
      examples[domain]
    ].join("\n");
  }

  if (difficulty === "student") {
    return [
      "Summary:",
      sentenceCase(simplified),
      "",
      "Key points:",
      "1. The text has a main claim and supporting details.",
      "2. Important terms are translated into plain language.",
      "3. You can now restate the idea in your own words.",
      "",
      examples[domain]
    ].join("\n");
  }

  return [
    "Executive explanation:",
    sentenceCase(simplified),
    "",
    "Interpretation:",
    "- Core thesis identified and compressed.",
    "- Domain-specific jargon normalized.",
    "- Practical implication highlighted for decision-making.",
    "",
    examples[domain]
  ].join("\n");
}

function getAiSettings() {
  return {
    provider: providerSelect.value,
    language: languageSelect.value,
    model: modelInput.value.trim()
  };
}

function saveSettings() {
  const settings = getAiSettings();
  localStorage.setItem(STORAGE_KEYS.provider, settings.provider);
  localStorage.setItem(STORAGE_KEYS.language, settings.language);
  localStorage.setItem(STORAGE_KEYS.model, settings.model);
  setStatus("Settings saved on this device.");
}

function loadSettings() {
  providerSelect.value = localStorage.getItem(STORAGE_KEYS.provider) || "local";
  languageSelect.value = localStorage.getItem(STORAGE_KEYS.language) || "en";
  modelInput.value = localStorage.getItem(STORAGE_KEYS.model) || "";
  updateProviderUi();
}

function updateProviderUi() {
  const provider = providerSelect.value;

  if (provider === "gemini") {
    modelInput.placeholder = "gemini-1.5-flash";
    return;
  }

  if (provider === "bggpt") {
    modelInput.placeholder = "gpt-4o-mini";
    return;
  }
}

function buildAiPrompt(text, difficulty, domain, language) {
  const languageName = languageNames[language] || "English";

  return [
    "You are ExplainIt, a zero-judgment explainer.",
    `Output language: ${languageName}.`,
    `Difficulty level: ${difficulty}.`,
    `Domain mode: ${domain}.`,
    "Response format:",
    "1) Short summary",
    "2) 3 key points",
    "3) 1 practical example",
    "4) If relevant, define hard terms in plain words",
    "Keep it clear, concise, and supportive.",
    "", 
    "Text to explain:",
    text
  ].join("\n");
}

async function explainViaProxy(text, difficulty, domain, language, provider, model) {
  const response = await fetch("/api/explain", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      text,
      provider,
      difficulty,
      domain,
      language,
      model
    })
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "Proxy request failed.");
  }

  if (!data.output || !String(data.output).trim()) {
    throw new Error("Proxy returned empty output.");
  }

  return data.output.trim();
}

async function explainText(text) {
  if (!text) {
    setStatus("Paste text first.");
    result.textContent = "";
    return;
  }

  const difficulty = difficultySelect.value;
  const domain = domainSelect.value;
  const { provider, language, model } = getAiSettings();

  setStatus("Explaining...");

  try {
    if (provider === "gemini") {
      result.textContent = await explainViaProxy(text, difficulty, domain, language, provider, model);
      setStatus(`Explained with Gemini in ${languageNames[language]}.`);
      return;
    }

    if (provider === "bggpt") {
      result.textContent = await explainViaProxy(text, difficulty, domain, language, provider, model);
      setStatus(`Explained with BGgpt in ${languageNames[language]}.`);
      return;
    }

    result.textContent = buildLevelExplanation(text, difficulty, domain);
    setStatus(`Explained locally as ${difficulty.toUpperCase()} in ${domain} mode.`);
  } catch (error) {
    result.textContent = buildLevelExplanation(text, difficulty, domain);
    setStatus(`${error.message} Falling back to local mode.`);
  }
}

function createParagraphItem(text, index) {
  const item = document.createElement("div");
  item.className = "paragraph-item";

  const para = document.createElement("p");
  para.textContent = text;

  const button = document.createElement("button");
  button.className = "btn";
  button.type = "button";
  button.textContent = `Explain Paragraph ${index + 1}`;
  button.addEventListener("click", async () => {
    await explainText(text);
  });

  item.append(para, button);
  return item;
}

function scanParagraphs() {
  const text = getInput();
  paragraphList.innerHTML = "";

  if (!text) {
    setStatus("Add input text, then scan paragraphs.");
    return;
  }

  const paragraphs = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  if (!paragraphs.length) {
    setStatus("No paragraphs detected.");
    return;
  }

  paragraphs.forEach((paragraph, index) => {
    paragraphList.appendChild(createParagraphItem(paragraph, index));
  });
  setStatus(`${paragraphs.length} paragraph(s) ready for one-tap explain.`);
}

async function readClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    if (!text.trim()) {
      setStatus("Clipboard is empty.");
      return "";
    }
    sourceText.value = text.trim();
    return text.trim();
  } catch (error) {
    setStatus("Clipboard read blocked. Paste manually.");
    return "";
  }
}

async function pasteClipboardOnly() {
  const text = await readClipboard();
  if (text) {
    setStatus("Clipboard pasted. Choose your mode and explain.");
  }
}

async function pasteAndExplain() {
  const text = await readClipboard();
  if (text) {
    await explainText(text);
    scanParagraphs();
  }
}

function copyOutput() {
  const output = result.textContent.trim();
  if (!output) {
    setStatus("No output to copy yet.");
    return;
  }

  navigator.clipboard.writeText(output)
    .then(() => setStatus("Output copied."))
    .catch(() => setStatus("Could not copy output."));
}

function hydrateSharedText() {
  const params = new URLSearchParams(window.location.search);
  const sharedText = params.get("text") || params.get("body");
  const quickPaste = params.get("quickPaste") === "1";

  if (sharedText) {
    sourceText.value = sharedText;
    explainText(sharedText);
    scanParagraphs();
    setStatus("Shared text loaded and explained.");
  }

  if (quickPaste) {
    setStatus("Quick mode active. Tap Paste + Explain.");
  }
}

function wireActions() {
  document.querySelector("#explainBtn").addEventListener("click", async () => explainText(getInput()));
  document.querySelector("#scanParagraphsBtn").addEventListener("click", scanParagraphs);
  document.querySelector("#pasteClipBtn").addEventListener("click", pasteClipboardOnly);
  document.querySelector("#pasteExplainBtn").addEventListener("click", pasteAndExplain);
  document.querySelector("#copyOutputBtn").addEventListener("click", copyOutput);
  document.querySelector("#saveSettingsBtn").addEventListener("click", saveSettings);
  providerSelect.addEventListener("change", updateProviderUi);
}

function initServiceWorker() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {
      setStatus("Offline mode unavailable on this browser.");
    });
  }
}

loadSettings();
wireActions();
hydrateSharedText();
initServiceWorker();
