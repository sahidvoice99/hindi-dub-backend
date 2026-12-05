import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { VOICE_CONFIG, DEFAULT_VOICE_ID } from "./voice-config";
import { parseWavBuffer, trimSilenceFromPcm, buildWavFromPcm } from "./audio-utils";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: "*",
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

let currentKeyIndex = 0;

function getCartesiaApiKeys(): string[] {
  const keys: string[] = [];

  if (process.env.CARTESIA_API_KEY) {
    keys.push(process.env.CARTESIA_API_KEY.trim());
  }

  for (let i = 1; i <= 20; i++) {
    const k = process.env[`CARTESIA_API_KEY_${i}`];
    if (k && k.trim()) {
      keys.push(k.trim());
    }
  }

  return Array.from(new Set(keys));
}

interface ParsedLine {
  speaker: string;
  voiceId: string;
  text: string;
}

function resolveVoiceId(speakerRaw: string): string {
  const clean = speakerRaw.trim().toLowerCase();

  for (const [, cfg] of Object.entries(VOICE_CONFIG)) {
    if (cfg.id.toLowerCase() === clean) {
      return cfg.id;
    }
    if (cfg.label.toLowerCase() === clean) {
      return cfg.id;
    }
        const aliases = (cfg as { aliases?: string[] }).aliases;
    if (Array.isArray(aliases) && aliases.some((alias: string) => alias.toLowerCase() === clean)) {
      return cfg.id;
    }

  }

  return DEFAULT_VOICE_ID;
}

function parseScript(script: string): ParsedLine[] {
  const lines = script
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: ParsedLine[] = [];

  for (const line of lines) {
    const colonIdx = line.indexOf(":");
    if (colonIdx > 0) {
      const speakerPart = line.slice(0, colonIdx).trim();
      const textPart = line.slice(colonIdx + 1).trim();
      if (textPart) {
        parsed.push({
          speaker: speakerPart,
          voiceId: resolveVoiceId(speakerPart),
          text: textPart,
        });
      }
    } else {
      parsed.push({
        speaker: "Narrator",
        voiceId: DEFAULT_VOICE_ID,
        text: line,
      });
    }
  }

  return parsed;
}

async function synthesizeLineWithCartesia(text: string, voiceId: string): Promise<Buffer> {
  const apiKeys = getCartesiaApiKeys();
  if (apiKeys.length === 0) {
    throw new Error("CARTESIA_API_KEY सेट नहीं है। कृपया Render Environment Variables में API Key जोड़ें।");
  }

  const totalKeys = apiKeys.length;
  let lastError = "Cartesia TTS request failed";

  for (let attempt = 0; attempt < totalKeys; attempt++) {
    const keyIndexToUse = (currentKeyIndex + attempt) % totalKeys;
    const apiKey = apiKeys[keyIndexToUse];

    try {
      const response = await fetch("https://api.cartesia.ai/tts/bytes", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "Cartesia-Version": "2025-04-16",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model_id: "sonic-3.5",
          transcript: text,
          voice: {
            mode: "id",
            id: voiceId,
          },
          language: "hi",
          output_format: {
            container: "wav",
            encoding: "pcm_s16le",
            sample_rate: 24000,
          },
        }),
      });

      if (response.ok) {
        currentKeyIndex = keyIndexToUse;
        const arrayBuffer = await response.arrayBuffer();
        return Buffer.from(arrayBuffer as unknown as ArrayBuffer);
      }

      const errorText = await response.text();
      lastError = `Key #${keyIndexToUse + 1} Error (${response.status}): ${errorText}`;

      if ([401, 402, 403, 429].includes(response.status)) {
        console.warn(`Key #${keyIndexToUse + 1} exhausted or unauthorized, rotating...`);
        continue;
      } else {
        throw new Error(lastError);
      }
    } catch (err: any) {
      lastError = err.message;
    }
  }

  throw new Error(`सभी API Keys का बैलेंस खत्म हो गया है या वे काम नहीं कर रही हैं। अंतिम त्रुटि: ${lastError}`);
}

app.get("/", (_req: Request, res: Response) => {
  const keysCount = getCartesiaApiKeys().length;
  res.json({
    status: "online",
    model: "sonic-3.5",
    language: "hi",
    configuredKeys: keysCount,
  });
});

app.post("/api/dub", async (req: Request, res: Response) => {
  try {
    const { script, trimSilence = true } = req.body || {};

    if (!script || typeof script !== "string" || !script.trim()) {
      res.status(400).send("कृपया डबिंग के लिए स्क्रिप्ट लिखें।");
      return;
    }

    const lines = parseScript(script);
    if (lines.length === 0) {
      res.status(400).send("स्क्रिप्ट में कोई मान्य लाइन नहीं मिली।");
      return;
    }

    const pcmChunks: Buffer[] = [];
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;

    for (const line of lines) {
      const wavBuffer = await synthesizeLineWithCartesia(line.text, line.voiceId);
      const parsed = parseWavBuffer(wavBuffer);

      sampleRate = parsed.sampleRate;
      numChannels = parsed.numChannels;
      bitsPerSample = parsed.bitsPerSample;

      const processedPcm = trimSilence
        ? trimSilenceFromPcm(parsed.pcmData, parsed.sampleRate, parsed.numChannels, parsed.bitsPerSample)
        : parsed.pcmData;

      pcmChunks.push(processedPcm);
    }

    const finalWavBuffer = buildWavFromPcm(pcmChunks, sampleRate, numChannels, bitsPerSample);

    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Disposition", 'attachment; filename="hindi-dubbed.wav"');
    res.send(finalWavBuffer);
  } catch (error: any) {
    console.error("Dubbing Error:", error);
    res.status(500).send(error.message || "ऑडियो जनरेट करने में समस्या आई।");
  }
});

app.listen(PORT, () => {
  console.log(`Hindi Dubbing Backend running on port ${PORT}`);
});
