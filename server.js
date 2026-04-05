const path = require("path");
const express = require("express");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 8080);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname)));

const languageNames = {
  en: "English",
  bg: "Bulgarian",
  de: "German"
};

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

async function explainWithGemini(text, difficulty, domain, language, model) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Server missing GEMINI_API_KEY.");
  }

  const modelName = model || process.env.GEMINI_MODEL || "gemini-1.5-flash";
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: buildAiPrompt(text, difficulty, domain, language) }] }],
      generationConfig: {
        temperature: 0.3,
        topP: 0.9
      }
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${body}`);
  }

  const data = await response.json();
  const output = data?.candidates?.[0]?.content?.parts?.map((part) => part.text).join("\n") || "";

  if (!output.trim()) {
    throw new Error("Gemini returned empty output.");
  }

  return output.trim();
}

async function explainWithBggpt(text, difficulty, domain, language, model) {
  const apiKey = process.env.BGGPT_API_KEY;
  const endpoint = process.env.BGGPT_ENDPOINT || "https://api.bggpt.ai/v1/chat/completions";

  if (!apiKey) {
    throw new Error("Server missing BGGPT_API_KEY.");
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model || process.env.BGGPT_MODEL || "gpt-4o-mini",
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content: "You are ExplainIt, a zero-judgment explainer."
        },
        {
          role: "user",
          content: buildAiPrompt(text, difficulty, domain, language)
        }
      ]
    })
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`BGgpt request failed: ${response.status} ${body}`);
  }

  const data = await response.json();
  const output = data?.choices?.[0]?.message?.content || "";

  if (!output.trim()) {
    throw new Error("BGgpt returned empty output.");
  }

  return output.trim();
}

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    providers: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      bggpt: Boolean(process.env.BGGPT_API_KEY)
    }
  });
});

app.post("/api/explain", async (req, res) => {
  const { text, provider, difficulty, domain, language, model } = req.body || {};

  if (!text || typeof text !== "string") {
    return res.status(400).json({ error: "Missing text." });
  }

  if (!["gemini", "bggpt"].includes(provider)) {
    return res.status(400).json({ error: "Provider must be gemini or bggpt." });
  }

  try {
    const output = provider === "gemini"
      ? await explainWithGemini(text, difficulty, domain, language, model)
      : await explainWithBggpt(text, difficulty, domain, language, model);

    return res.json({ output });
  } catch (error) {
    return res.status(502).json({ error: error.message || "Provider call failed." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.listen(port, () => {
  console.log(`ExplainIt server running on http://localhost:${port}`);
});
