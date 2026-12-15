import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

const app = express();
const PORT = 3000;

// 1. Trust Proxy configuration for Cloud Run / reverse proxies / load balancers
app.set("trust proxy", 1);

// 2. Standard security headers middleware
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  // Allow framing for AI Studio preview iframe compatibility while blocking external malicious framing
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  next();
});

// 3. Simple in-memory sliding window rate limiter for API endpoints (protect against abuse / rate limits)
const apiHitTracker = new Map<string, { count: number; resetTime: number }>();
app.use("/api", (req, res, next) => {
  const ip = req.ip || req.socket.remoteAddress || "unknown_ip";
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 120; // 120 requests per minute per IP

  const record = apiHitTracker.get(ip);
  if (!record || now > record.resetTime) {
    apiHitTracker.set(ip, { count: 1, resetTime: now + windowMs });
  } else {
    record.count += 1;
    if (record.count > maxRequests) {
      return res.status(429).json({
        success: false,
        error: "Too many requests. Please pause for a minute and try again."
      });
    }
  }
  next();
});

// Increase limit for audio base64 uploads (max 20s voice recording ~ 500KB - 1MB)
app.use(express.json({ limit: "15mb" }));

// Initialize Google GenAI lazy client & API Secret check
function getGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({ apiKey });
}

// Endpoint: Evaluate spoken sentence
// Helper function to evaluate word overlap accuracy deterministically
function evaluateWordsAccuracy(target: string, spoken: string): { score: number; isMatch: boolean } {
  const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
  const targetWords = clean(target).split(/\s+/).filter(Boolean);
  const spokenWords = clean(spoken).split(/\s+/).filter(Boolean);

  if (targetWords.length === 0) return { score: 5, isMatch: true };
  if (spokenWords.length === 0) return { score: 1, isMatch: false };

  let matched = 0;
  // Create a copy of spoken words to avoid matching the same spoken word multiple times for different target words
  const availableSpoken = [...spokenWords];

  for (const tw of targetWords) {
    // Find the first index in availableSpoken that matches tw closely
    const matchIdx = availableSpoken.findIndex(sw => {
      if (sw === tw) return true;
      // Allow minor variations like singular/plural or past tense
      if (sw === tw + "s" || sw === tw + "es" || sw === tw + "ed" || sw === tw + "ing" ||
          tw === sw + "s" || tw === sw + "es" || tw === sw + "ed" || tw === sw + "ing") {
        return true;
      }
      return false;
    });

    if (matchIdx !== -1) {
      matched++;
      // Remove this spoken word so it is consumed
      availableSpoken.splice(matchIdx, 1);
    }
  }

  const ratio = matched / targetWords.length;
  let score = 1;
  let isMatch = false;

  if (ratio >= 0.90) {
    score = 5;
    isMatch = true;
  } else if (ratio >= 0.75) {
    score = 4;
    isMatch = true;
  } else if (ratio >= 0.60) {
    score = 3;
    isMatch = true; // Minimum passing score of 3 stars
  } else if (ratio >= 0.35) {
    score = 2;
    isMatch = false;
  } else {
    score = 1;
    isMatch = false;
  }

  return { score, isMatch };
}

app.post("/api/evaluate-speech", async (req, res) => {
  try {
    const { targetSentence, audioBase64, mimeType, transcriptFallback, language } = req.body;
    const ai = getGenAI();

    // 1. Strict real-time pre-check: if we have a transcript from the browser, check it FIRST!
    // If they got a low score (less than 60% of words matched), fail them instantly.
    // This provides lightning-fast feedback (under 50ms) instead of waiting for Gemini,
    // and ensures that incorrect or mumble attempts are rejected strictly!
    if (transcriptFallback) {
      const evaluation = evaluateWordsAccuracy(targetSentence, transcriptFallback);
      if (!evaluation.isMatch) {
        const feedbackEn = `You spoke "${transcriptFallback}", but the correct sentence is "${targetSentence}". Listen closely and try again!`;
        const feedbackTe = `మీరు "${transcriptFallback}" అన్నారు. కానీ సరియైన వాక్యం "${targetSentence}". శ్రద్ధగా విని మళ్ళీ పలకండి!`;
        const finalFeedback = language === "te" ? feedbackTe : feedbackEn;
        
        return res.json({
          success: true,
          feedback: finalFeedback,
          feedbackEnglish: feedbackEn,
          feedbackTelugu: feedbackTe,
          pronunciationScore: evaluation.score,
          detectedWords: transcriptFallback
        });
      }
    }

    if (!ai) {
      // Fallback evaluation if GEMINI_API_KEY is not configured yet
      if (transcriptFallback) {
        const evaluation = evaluateWordsAccuracy(targetSentence, transcriptFallback);
        if (!evaluation.isMatch) {
          return res.json({
            success: true,
            feedback: language === "te"
              ? `మీరు "${transcriptFallback}" అన్నారు. కానీ సరియైన వాక్యం "${targetSentence}". మళ్ళీ ప్రయత్నించండి!`
              : `You said "${transcriptFallback}", but the target sentence is "${targetSentence}". Listen closely and try again!`,
            pronunciationScore: evaluation.score,
            detectedWords: transcriptFallback
          });
        }
      }
      return res.json({
        success: true,
        feedback: language === "te" 
          ? "చాలా బాగా చెప్పారు! మీ ఉచ్ఛారణ స్పష్టంగా ఉంది. ప్రతిరోజూ ఇలాగే సాధన చేయండి!" 
          : "Well spoken! Your pronunciation is clear and confident. Keep practicing this sentence out loud every day!",
        pronunciationScore: 5,
        detectedWords: transcriptFallback || targetSentence
      });
    }

    const promptText = `
You are Chinnu, an English teacher evaluating a student's pronunciation and accuracy.
Target English Sentence: "${targetSentence}"
${transcriptFallback ? `Student speech recognition detected: "${transcriptFallback}"` : "Listen to their attached audio recording."}

CRITICAL STRICTNESS RULES:
1. BE EXTREMELY STRICT. If the user spoke wrong words, mumbled, or got less than 70% of the words correct, you MUST give a pronunciationScore of 1 or 2 (failing).
2. DO NOT give a passing score (3, 4, or 5) for effort if they spoke incorrect words. They must only pass if they actually spoke the target sentence correctly.
3. Point out the specific words they mispronounced in your feedback.
4. Return exact detectedText that the student actually spoke.
5. Provide short, encouraging feedback in English (2 sentences max) and a simple Telugu translation.

Respond strictly in valid JSON format:
{
  "feedbackEnglish": "Short correction or pronunciation feedback",
  "feedbackTelugu": "Simple Telugu translation of the feedback",
  "pronunciationScore": 4, // integer 1 to 5
  "detectedText": "Exact words spoken"
}
`;

    const parts: any[] = [];
    if (audioBase64 && mimeType) {
      parts.push({
        inlineData: {
          data: audioBase64,
          mimeType: mimeType
        }
      });
    }
    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        temperature: 0.3,
        maxOutputTokens: 250
      }
    });

    const responseText = response.text || "{}";
    let parsed: any;
    try {
      parsed = JSON.parse(responseText);
    } catch (e) {
      parsed = {
        feedbackEnglish: "Great effort speaking clearly! Keep practicing every day with confidence.",
        feedbackTelugu: "చక్కగా మాట్లాడారు! ప్రతిరోజూ ధైర్యంగా సాధన చేయండి.",
        pronunciationScore: 4,
        detectedText: transcriptFallback || targetSentence
      };
    }

    // Post-verification check to ensure strict accuracy if speech transcript fallback exists
    if (transcriptFallback) {
      const wordCheck = evaluateWordsAccuracy(targetSentence, transcriptFallback);
      if (!wordCheck.isMatch && (parsed.pronunciationScore || 4) >= 3) {
        parsed.pronunciationScore = wordCheck.score;
        parsed.detectedText = transcriptFallback;
        parsed.feedbackEnglish = `You spoke "${transcriptFallback}", but the target sentence is "${targetSentence}". Listen closely and try again!`;
        parsed.feedbackTelugu = `మీరు "${transcriptFallback}" అన్నారు. కానీ సరియైన వాక్యం "${targetSentence}". శ్రద్ధగా విని మళ్ళీ పలకండి!`;
      }
    }

    const finalFeedback = language === "te" ? (parsed.feedbackTelugu || parsed.feedbackEnglish) : parsed.feedbackEnglish;

    res.json({
      success: true,
      feedback: finalFeedback,
      feedbackEnglish: parsed.feedbackEnglish,
      feedbackTelugu: parsed.feedbackTelugu,
      pronunciationScore: parsed.pronunciationScore || 4,
      detectedWords: parsed.detectedText || transcriptFallback || targetSentence
    });
  } catch (error: any) {
    console.error("Error evaluating speech:", error);
    res.status(500).json({
      success: false,
      error: "Could not evaluate audio. Please try speaking again.",
      fallbackFeedback: req.body.language === "te"
        ? "మీ గొంతు బాగా వినబడింది! ఇంకొకసారి స్పష్టంగా చెప్పడానికి ప్రయత్నించండి."
        : "Good effort! Try speaking one more time slowly and clearly."
    });
  }
});

// Endpoint: Generate interactive English quiz questions with Gemini tailored to Kids, B.Tech Students, or Elders
app.post("/api/generate-quiz", async (req, res) => {
  try {
    const { topic, gradeLevel, targetAudience = "kids", language } = req.body;
    const ai = getGenAI();

    // Fallback questions if offline or no key configured
    if (!ai) {
      let fallbackQuestions = [
        {
          id: "q1",
          questionEn: "Choose the correct word: 'Chinnu ___ walking to school.'",
          questionTe: "సరియైన పదం ఎంచుకోండి: 'Chinnu ___ walking to school.'",
          options: ["is", "am", "are"],
          correctAnswer: "is",
          explanationTe: "ఒకరి గురించి (Chinnu) మాట్లాడేటప్పుడు 'is' వాడాలి."
        },
        {
          id: "q2",
          questionEn: "What is the English word for 'పుస్తకం'?",
          questionTe: "'పుస్తకం' కి ఇంగ్లీష్ పదం ఏమిటి?",
          options: ["Book", "Pen", "Bag"],
          correctAnswer: "Book",
          explanationTe: "పుస్తకాన్ని ఇంగ్లీషులో Book అంటారు."
        }
      ];

      if (targetAudience === "btech") {
        fallbackQuestions = [
          {
            id: "b1",
            questionEn: "Complete polite interview greeting: 'Good morning sir, thank you for giving me this ___.'",
            questionTe: "ఇంటర్వ్యూలో మర్యాదగా చెప్పడానికి: 'Good morning sir, thank you for giving me this ___.'",
            options: ["opportunity", "demanding", "ordering"],
            correctAnswer: "opportunity",
            explanationTe: "'Opportunity' అంటే అవకాశం. ఇంటర్వ్యూ ఇచ్చినందుకు కృతజ్ఞతలు చెప్పే పద్ధతి."
          },
          {
            id: "b2",
            questionEn: "Choose correct passive voice: 'The project report ___ submitted by our team yesterday.'",
            questionTe: "సరియైన పదం ఎంచుకోండి: 'The project report ___ submitted by our team yesterday.'",
            options: ["was", "is", "were"],
            correctAnswer: "was",
            explanationTe: "నిన్న పూర్తయిన ఏకవచనం (project report) కాబట్టి 'was submitted' వాడాలి."
          }
        ];
      } else if (targetAudience === "elders") {
        fallbackQuestions = [
          {
            id: "e1",
            questionEn: "How do you politely ask a doctor in English: 'నాకు తలనొప్పిగా ఉంది'?",
            questionTe: "డాక్టర్ గారితో ఇంగ్లీష్ లో 'నాకు తలనొప్పిగా ఉంది' అని మర్యాదగా ఎలా చెప్పాలి?",
            options: ["I have a slight headache, doctor.", "My head is beating loud.", "Headache give me doctor."],
            correctAnswer: "I have a slight headache, doctor.",
            explanationTe: "'I have a slight headache' అనేది వైద్యులతో మాట్లాడటానికి స్పష్టమైన గౌరవప్రదమైన వాక్యం."
          },
          {
            id: "e2",
            questionEn: "Choose the polite phrase at a bank: 'Could you please help me fill this ___?'",
            questionTe: "బ్యాంకులో సహాయం అడగడానికి: 'Could you please help me fill this ___?'",
            options: ["form", "money", "branch"],
            correctAnswer: "form",
            explanationTe: "దరఖాస్తు నింపడంలో సహాయం కోరడానికి 'fill this form' అని అడగాలి."
          }
        ];
      }

      return res.json({
        success: true,
        questions: fallbackQuestions
      });
    }

    let audienceInstruction = "rural school kids learning spoken English and basic grammar";
    if (targetAudience === "btech") {
      audienceInstruction = "B.Tech college students and engineering graduates preparing for IT campus interviews, formal office meetings, email etiquette, and professional presentations";
    } else if (targetAudience === "elders") {
      audienceInstruction = "senior citizens and aged persons learning polite daily spoken English for hospital visits, bank conversations, travel, and talking with grandchildren respectfully";
    }

    const promptText = `
You are Chinnu, an expert bilingual English teacher for Telugu speakers in Andhra Pradesh / Telangana.
Generate 4 practical, engaging multiple-choice spoken English quiz questions specifically designed for: ${audienceInstruction}.
Topic: "${topic || "Daily Spoken English Mastery & Grammar"}"

Requirements:
1. Questions must match the exact difficulty level of ${targetAudience} (${audienceInstruction}).
2. Provide 3 realistic options per question.
3. Provide simple, crystal-clear Telugu explanations for why the correct answer is right so the learner understands the logic.
4. Respond strictly in valid JSON format with this exact structure:
{
  "questions": [
    {
      "id": "gen1",
      "questionEn": "Question text in English",
      "questionTe": "Question translation or prompt in Telugu",
      "options": ["Option A", "Option B", "Option C"],
      "correctAnswer": "Option A",
      "explanationTe": "Clear Telugu explanation of grammar/meaning"
    }
  ]
}
`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: promptText,
      config: {
        responseMimeType: "application/json",
        temperature: 0.7,
        maxOutputTokens: 450
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json({
      success: true,
      questions: parsed.questions || []
    });
  } catch (error) {
    console.error("Error generating quiz:", error);
    res.status(500).json({ success: false, error: "Could not generate quiz" });
  }
});

// Simple in-memory cache for TTS audio buffers to deliver instant audio to students
const ttsAudioCache = new Map<string, Buffer>();

// Endpoint: High-clarity audio proxy for Telugu and English speech synthesis
app.get("/api/tts", async (req, res) => {
  try {
    const text = req.query.text as string;
    const lang = (req.query.lang as string) || "te";
    if (!text) {
      return res.status(400).send("No text provided");
    }

    const cacheKey = `${lang}_${text}`;
    if (ttsAudioCache.has(cacheKey)) {
      res.set("Content-Type", "audio/mpeg");
      res.set("Cache-Control", "public, max-age=86400");
      return res.send(ttsAudioCache.get(cacheKey));
    }

    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(text)}`;
    const response = await fetch(ttsUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
      }
    });

    if (!response.ok) {
      throw new Error(`Google TTS returned ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (ttsAudioCache.size < 500) {
      ttsAudioCache.set(cacheKey, buffer);
    }

    res.set("Content-Type", "audio/mpeg");
    res.set("Cache-Control", "public, max-age=86400");
    res.send(buffer);
  } catch (error) {
    console.error("Error streaming TTS audio:", error);
    res.status(500).send("TTS Error");
  }
});

// Endpoint: Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", app: "Chinnu Spoken English" });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Chinnu server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
