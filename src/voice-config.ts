export interface VoiceMapping {
  id: string;
  label: string;
  gender: "female" | "male";
  voiceId: string;
}

/**
 * यहाँ अपनी Cartesia AI की असली Voice IDs पेस्ट करें।
 * अभी प्लेसहोल्डर के तौर पर डिफ़ॉल्ट IDs दी गई हैं।
 */
export const VOICE_CONFIG: Record<string, VoiceMapping> = {
  "लड़की 1": {
    id: "female_1",
    label: "लड़की 1",
    gender: "female",
    voiceId: "694f9389-aac1-45b6-b726-9d9369183238", // अपनी Female 1 Voice ID यहाँ बदलें
  },
  "लड़की 2": {
    id: "female_2",
    label: "लड़की 2",
    gender: "female",
    voiceId: "a0e99841-438c-4a64-b679-ae501e7d6091", // अपनी Female 2 Voice ID यहाँ बदलें
  },
  "लड़की 3": {
    id: "female_3",
    label: "लड़की 3",
    gender: "female",
    voiceId: "79a125e8-cd45-4c13-8a67-188112f4dd22", // अपनी Female 3 Voice ID यहाँ बदलें
  },
  "लड़की 4": {
    id: "female_4",
    label: "लड़की 4",
    gender: "female",
    voiceId: "156fb8d2-335b-4950-9cb3-a2d33befec77", // अपनी Female 4 Voice ID यहाँ बदलें
  },
  "लड़की 5": {
    id: "female_5",
    label: "लड़की 5",
    gender: "female",
    voiceId: "e07c00bc-4134-4eae-9ea4-1a55fb45746b", // अपनी Female 5 Voice ID यहाँ बदलें
  },
  "लड़की 6": {
    id: "female_6",
    label: "लड़की 6",
    gender: "female",
    voiceId: "f786b574-daa5-4673-aa0c-cbe3e8534c02", // अपनी Female 6 Voice ID यहाँ बदलें
  },
  "लड़की 7": {
    id: "female_7",
    label: "लड़की 7",
    gender: "female",
    voiceId: "248be419-c632-4f23-adf1-5324ed7dbf1b", // अपनी Female 7 Voice ID यहाँ बदलें
  },
  "लड़का 1": {
    id: "male_1",
    label: "लड़का 1",
    gender: "male",
    voiceId: "a167e0f3-df7e-4d52-a9c3-f949145efdab", // अपनी Male 1 Voice ID यहाँ बदलें
  },
  "लड़का 2": {
    id: "male_2",
    label: "लड़का 2",
    gender: "male",
    voiceId: "79f8b5fb-2cc8-479a-80df-29f7a7cf1a3e", // अपनी Male 2 Voice ID यहाँ बदलें
  },
  "लड़का 3": {
    id: "male_3",
    label: "लड़का 3",
    gender: "male",
    voiceId: "5619d38c-cf51-4d8e-9575-48f61a280413", // अपनी Male 3 Voice ID यहाँ बदलें
  },
  "लड़का 4": {
    id: "male_4",
    label: "लड़का 4",
    gender: "male",
    voiceId: "41534e16-2966-4c6b-9670-111411def906", // अपनी Male 4 Voice ID यहाँ बदलें
  },
  "लड़का 5": {
    id: "male_5",
    label: "लड़का 5",
    gender: "male",
    voiceId: "829ccd10-f8b3-43cd-b8a0-4aeaa81f3b30", // अपनी Male 5 Voice ID यहाँ बदलें
  },
};

export const DEFAULT_VOICE_ID = VOICE_CONFIG["लड़की 1"].voiceId;
