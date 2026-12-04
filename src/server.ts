import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { VOICE_CONFIG, DEFAULT_VOICE_ID } from "./voice-config";
import { parseWavBuffer, trimSilenceFromPcm, buildWavFromPcmChunks } from "./audio-utils";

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
app.use(express.json({ limit: "5mb" }));

function getCartesiaApiKeys(): string[] {
  const keys: string[] = [];

  if (process.env.CARTESIA_API_KEY) {
    keys.push(process.env.CARTESIA_API_KEY.trim());
  }

  for (let i = 2; i <= 50; i++) {
    const key = process.env[`CARTESIA_API_KEY_${i}`];
    if (key && key.trim()) {
      keys.push(key.trim());
    }
  }

  return keys;
}

let currentKeyIndex = 0;

interface ScriptLine {
  character: string;
  voiceId: string;
  text: string;
}

function parseScript(rawScript: string): ScriptLine[] {
  const lines = rawScript
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const parsed: ScriptLine[] = [];

  for (const line of lines) {
    const match = line.match(/^\[(.*?)\]\s*:\s*(.+)$/);
    if (match) {
      const tag = match[1].trim();
      const text = match[2].trim();
      const mapping = VOICE_CONFIG[tag];
      parsed.push({
        character: tag,
        voiceId: mapping ? mapping.voiceId : DEFAULT_VOICE_ID,
        text,
      });
    } else {
      parsed.push({
        character: "Default",
        voiceId: DEFAULT_VOICE_ID,
        text: line,
      });
    }
  }

  return parsed;
}

async function synthesizeWithRotation(
  text: string,
  voiceId: string,
  speed: string
): Promise<Buffer> {
  const apiKeys = getCartesiaApiKeys();
  if (apiKeys.length === 0) {
    throw new Error("सर्वर पर कोई भी CARTESIA_API_KEY सेट नहीं है।");
  }

  const totalKeys = apiKeys.length;
  let lastError = "";

  const speedMap: Record<string, string> = {
    slow: "slow",
    normal: "normal",
    fast: "fast",
  };
  const selectedSpeed = speedMap[speed] || "normal";

  for (let attempt = 0; attempt < totalKeys; attempt++) {
    const keyIndexToUse = (currentKeyIndex + attempt) % totalKeys;
    const apiKey = apiKeys[keyIndexToUse];

    try {
      const response = await fetch("https://api.cartesia.ai/tts/bytes", {
        method: "POST",
        headers: {
          "X-API-Key": apiKey,
          "Cartesia-Version": "2024-11-13",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model_id: "sonic-3.5",
          transcript: text,
          voice: {
            mode: "id",
            id: voiceId,
            __experimental_controls: {
              speed: selectedSpeed,
            },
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
        const arrayBuffer = await response.arrayBuffer();return Buffer.from(arrayBuffer as unknown as ArrayBuffer);

        return Buffer.return Buffer.from(arrayBuffer as unknown as ArrayBuffer);
        from(arrayBuffer);
      }

      const errorText = await response.text();
      lastError = `Key #${keyIndexToUse + 1} Error (${response.status}): ${errorText}`;

      if ([401, 402, 403, 429].includes(response.status)) {
        console.warn(`Key #${keyIndexToUse + 1} exhausted/failed. Rotating to next key...`);
        continue;
      } else {
        throw new Error(lastError);
      }
    } catch (err: any) {
      lastError = err.message;
    }
  }

  throw new Error(`सभी API Keys का बैलेंस खत्म हो गया है या वे काम नहीं कर रही हैं। विवरण: ${lastError}`);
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
    const { script, trimSilence = true, speed = "normal" } = req.body;

    if (!script || typeof script !== "string" || !script.trim()) {
      res.status(400).send("कृपया डबिंग के लिए स्क्रिप्ट लिखें।");
      return;
    }

    const lines = parseScript(script);
    if (lines.length === 0) {
      res.status(400).send("स्क्रिप्ट में कोई मान्य संवाद नहीं मिला।");
      return;
    }

    const pcmChunks: Buffer[] = [];
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;

    for (const line of lines) {
      const wavBuffer = await synthesizeWithRotation(line.text, line.voiceId, speed);
      const parsed = parseWavBuffer(wavBuffer);

      sampleRate = parsed.sampleRate;
      numChannels = parsed.numChannels;
      bitsPerSample = parsed.bitsPerSample;

      const processedPcm = trimSilence
        ? trimSilenceFromPcm(parsed.pcmData, sampleRate)
        : parsed.pcmData;

      pcmChunks.push(processedPcm);
    }

    const finalWavBuffer = buildWavFromPcmChunks(
      pcmChunks,
      sampleRate,
      numChannels,
      bitsPerSample
    );

    res.setHeader("Content-Type", "audio/wav");
    res.setHeader("Content-Disposition", 'attachment; filename="dubbed-audio.wav"');
    res.send(finalWavBuffer);
  } catch (error: any) {
    console.error("Dubbing Error:", error);
    res.status(500).send(error.message || "सर्वर पर ऑडियो बनाते समय त्रुटि हुई।");
  }
});

app.listen(PORT, () => {
  console.log(`Hindi Dubbing Backend running on port ${PORT}`);
});
