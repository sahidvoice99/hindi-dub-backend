/**
 * WAV फ़ाइल से PCM ऑडियो डेटा निकालने, साइलेंस ट्रिम करने
 * और कई ऑडियो क्लिप्स को आपस में जोड़ने के लिए यूटिलिटी।
 */

interface ParsedWav {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcmData: Buffer;
}

export function parseWavBuffer(buffer: Buffer): ParsedWav {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Invalid WAV format received from TTS API");
  }

  let offset = 12;
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let pcmData = Buffer.alloc(0);

  while (offset < buffer.length) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);

    if (chunkId === "fmt ") {
      numChannels = buffer.readUInt16LE(offset + 10);
      sampleRate = buffer.readUInt32LE(offset + 12);
      bitsPerSample = buffer.readUInt16LE(offset + 22);
    } else if (chunkId === "data") {
      pcmData = buffer.subarray(offset + 8, offset + 8 + chunkSize);
      break;
    }

    offset += 8 + chunkSize;
  }

  return { sampleRate, numChannels, bitsPerSample, pcmData };
}

/**
 * 16-bit PCM ऑडियो बफर के आगे और पीछे से साइलेंस (Silence) काटता है।
 */
export function trimSilenceFromPcm(
  pcmData: Buffer,
  sampleRate: number,
  threshold = 350, // साइलेंस पहचानने की सेंसिटिविटी
  paddingMs = 80   // प्राकृतिक साँस/गैप के लिए 80ms का हल्का मार्जिन
): Buffer {
  const bytesPerSample = 2; // 16-bit PCM
  const totalSamples = Math.floor(pcmData.length / bytesPerSample);
  if (totalSamples === 0) return pcmData;

  let startSample = 0;
  let endSample = totalSamples - 1;

  // आगे का साइलेंस ढूँढें
  for (let i = 0; i < totalSamples; i++) {
    const amplitude = Math.abs(pcmData.readInt16LE(i * bytesPerSample));
    if (amplitude > threshold) {
      startSample = i;
      break;
    }
  }

  // पीछे का साइलेंस ढूँढें
  for (let i = totalSamples - 1; i >= startSample; i--) {
    const amplitude = Math.abs(pcmData.readInt16LE(i * bytesPerSample));
    if (amplitude > threshold) {
      endSample = i;
      break;
    }
  }

  const paddingSamples = Math.floor((sampleRate * paddingMs) / 1000);
  const finalStart = Math.max(0, startSample - paddingSamples);
  const finalEnd = Math.min(totalSamples - 1, endSample + paddingSamples);

  return pcmData.subarray(finalStart * bytesPerSample, (finalEnd + 1) * bytesPerSample);
}

/**
 * सभी PCM ऑडियो टुकड़ों को जोड़कर एक वैलिड WAV फ़ाइल बफर बनाता है।
 */
export function buildWavFromPcmChunks(
  chunks: Buffer[],
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  // दो संवादों के बीच 150ms का स्वाभाविक पॉज़ (Pause) जोड़ें
  const gapBytes = Math.floor((sampleRate * 0.15) * (bitsPerSample / 8) * numChannels);
  const silenceGap = Buffer.alloc(gapBytes);

  const combinedChunks: Buffer[] = [];
  chunks.forEach((chunk, index) => {
    combinedChunks.push(chunk);
    if (index < chunks.length - 1) {
      combinedChunks.push(silenceGap);
    }
  });

  const totalPcmData = Buffer.concat(combinedChunks);
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const wavHeader = Buffer.alloc(44);

  wavHeader.write("RIFF", 0);
  wavHeader.writeUInt32LE(36 + totalPcmData.length, 4);
  wavHeader.write("WAVE", 8);
  wavHeader.write("fmt ", 12);
  wavHeader.writeUInt32LE(16, 16); // Subchunk1Size (PCM)
  wavHeader.writeUInt16LE(1, 20);  // AudioFormat (1 = PCM)
  wavHeader.writeUInt16LE(numChannels, 22);
  wavHeader.writeUInt32LE(sampleRate, 24);
  wavHeader.writeUInt32LE(byteRate, 28);
  wavHeader.writeUInt16LE(blockAlign, 32);
  wavHeader.writeUInt16LE(bitsPerSample, 34);
  wavHeader.write("data", 36);
  wavHeader.writeUInt32LE(totalPcmData.length, 40);

  return Buffer.concat([wavHeader, totalPcmData]);
}
