export type VoiceGender = "female" | "male";

export interface VoiceOption {
  id: string;
  label: string;
  gender: VoiceGender;
  aliases?: string[];
}

export const VOICE_CONFIG: VoiceOption[] = [
  // 1 नंबर पर — लड़की 1
  {
    id: "F358df2e-9254-48a8-a4c1-d7e2c22cec69",
    label: "लड़की 1",
    gender: "female",
    aliases: ["1", "female 1", "ladki 1", "girl 1", "default", "female"],
  },
  {
    id: "4459a9a5-69d6-4680-b970-e13dc51845b6",
    label: "लड़की 2",
    gender: "female",
    aliases: ["2", "female 2", "ladki 2", "girl 2"],
  },
  {
    id: "e6b71342-48f1-4c70-a13a-d197b176ff24",
    label: "लड़की 3",
    gender: "female",
    aliases: ["3", "female 3", "ladki 3", "girl 3"],
  },
  {
    id: "32b0f12b-67c3-421d-8850-b46c019ced91",
    label: "लड़की 4",
    gender: "female",
    aliases: ["4", "female 4", "ladki 4", "girl 4"],
  },
  {
    id: "a631bc8b-ea1c-49bb-8dab-7a118afd11b8",
    label: "लड़की 5",
    gender: "female",
    aliases: ["5", "female 5", "ladki 5", "girl 5"],
  },
  {
    id: "6b02ffe5-e3cb-48c0-a023-c72f85953375",
    label: "लड़की 6",
    gender: "female",
    aliases: ["6", "female 6", "ladki 6", "girl 6"],
  },
  {
    id: "0f14d8cb-f039-41fe-a813-a9b4bee7eed8",
    label: "लड़की 7",
    gender: "female",
    aliases: ["7", "female 7", "ladki 7", "girl 7"],
  },
  {
    id: "a81fccdc-5595-4dfc-ae76-4de6a515b8a2",
    label: "लड़की 8",
    gender: "female",
    aliases: ["8", "female 8", "ladki 8", "girl 8"],
  },
  {
    id: "e8e5fffb-252c-436d-b842-8879b84445b6",
    label: "लड़की 9",
    gender: "female",
    aliases: ["9", "female 9", "ladki 9", "girl 9"],
  },

  // लड़का (1 से 10)
  {
    id: "9b953e7b-86a8-42f0-b625-1434fb15392b",
    label: "लड़का 1",
    gender: "male",
    aliases: ["male 1", "ladka 1", "boy 1", "male"],
  },
  {
    id: "b5fbb8ab-ef8c-4b92-b040-31b5ec2ec2e9",
    label: "लड़का 2",
    gender: "male",
    aliases: ["male 2", "ladka 2", "boy 2"],
  },
  {
    id: "97303aad-1a66-4edf-870a-58e6ba545005",
    label: "लड़का 3",
    gender: "male",
    aliases: ["male 3", "ladka 3", "boy 3"],
  },
  {
    id: "c7be5dde-c1e6-4ebe-9096-ddc4b4edb1cc",
    label: "लड़का 4",
    gender: "male",
    aliases: ["male 4", "ladka 4", "boy 4"],
  },
  {
    id: "4e1a8eca-d53a-45ea-bb73-5c00be75f03e",
    label: "लड़का 5",
    gender: "male",
    aliases: ["male 5", "ladka 5", "boy 5"],
  },
  {
    id: "78e608e9-7258-464d-83c0-badcef173bab",
    label: "लड़का 6",
    gender: "male",
    aliases: ["male 6", "ladka 6", "boy 6"],
  },
  {
    id: "14008c51-fbf4-418e-ae23-9316a03dcfa2",
    label: "लड़का 7",
    gender: "male",
    aliases: ["male 7", "ladka 7", "boy 7"],
  },
  {
    id: "098fb15d-2597-4186-8b74-25340050b6e7",
    label: "लड़का 8",
    gender: "male",
    aliases: ["male 8", "ladka 8", "boy 8"],
  },
  {
    id: "adf97b9d-905c-41de-9fe9-afb387116d06",
    label: "लड़का 9",
    gender: "male",
    aliases: ["male 9", "ladka 9", "boy 9"],
  },
  {
    id: "4df027cb-2920-4a1f-8c34-f21529d5c3fe",
    label: "लड़का 10",
    gender: "male",
    aliases: ["male 10", "ladka 10", "boy 10"],
  },
];

export const DEFAULT_VOICE_ID = VOICE_CONFIG[0].id;

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function resolveVoiceId(speakerRaw?: string | null): string {
  if (!speakerRaw) return DEFAULT_VOICE_ID;
  const cleaned = speakerRaw.trim();
  if (!cleaned) return DEFAULT_VOICE_ID;

  // अगर सीधे कोई Voice ID (UUID) भेजी जाए
  if (UUID_REGEX.test(cleaned)) {
    return cleaned;
  }

  const lower = cleaned.toLowerCase();

  // सीधे ID या label या alias से मैच करें
  const exactMatch = VOICE_CONFIG.find(
    (v) =>
      v.id.toLowerCase() === lower ||
      v.label.toLowerCase() === lower ||
      v.aliases?.some((a) => a.toLowerCase() === lower)
  );
  if (exactMatch) return exactMatch.id;

  // आंशिक मैच (जैसे "लड़की 3" या "ladka 5")
  const partialMatch = VOICE_CONFIG.find(
    (v) =>
      lower.includes(v.label.toLowerCase()) ||
      v.aliases?.some((a) => lower.includes(a.toLowerCase()))
  );
  if (partialMatch) return partialMatch.id;

  // जेंडर के आधार पर पहली वॉइस
  if (lower.includes("लड़का") || lower.includes("male") || lower.includes("boy") || lower.includes("ladka")) {
    return VOICE_CONFIG.find((v) => v.gender === "male")?.id ?? DEFAULT_VOICE_ID;
  }
  if (lower.includes("लड़की") || lower.includes("female") || lower.includes("girl") || lower.includes("ladki")) {
    return VOICE_CONFIG.find((v) => v.gender === "female")?.id ?? DEFAULT_VOICE_ID;
  }

  return DEFAULT_VOICE_ID;
}
