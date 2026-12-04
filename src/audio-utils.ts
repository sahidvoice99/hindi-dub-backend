/**
 * WAV फ़ाइल से PCM ऑडियो डेटा निकालने, साइलेंस ट्रिम करने
 * और कई ऑडियो क्लिप्स को आपस में जोड़ने के लिए यूटिलिटी फ़ंक्शन
 */

export interface ParsedWav {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcmData: Buffer;
}

export function parseWavBuffer(buffer: Buffer): ParsedWav {
  if (buffer.toString("ascii", 0, 4) !== "RIFF" || buffer.toString("ascii", 8, 12) !== "WAVE") {
    throw new Error("Invalid WAV format received");
  }

  let offset = 12;
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let pcmData = Buffer.alloc(0);

  while (offset + 8 <= buffer.length) {
    const chunkId = buffer.toString("ascii", offset, offset + 4);
    const chunkSize = buffer.readUInt32LE(offset + 4);
    const chunkStart = offset + 8;
    const chunkEnd = Math.min(chunkStart + chunkSize, buffer.length);

    if (chunkId === "fmt " && chunkSize >= 16 && chunkStart + 16 <= buffer.length) {
      numChannels = buffer.readUInt16LE(chunkStart + 2);
      sampleRate = buffer.readUInt32LE(chunkStart + 4);
      bitsPerSample = buffer.readUInt16LE(chunkStart + 14);
    } else if (chunkId === "data") {
      pcmData = Buffer.from(buffer.subarray(chunkStart, chunkEnd));
    }

    offset = chunkStart + chunkSize + (chunkSize % 2);
  }

  return {
    sampleRate,
    numChannels,
    bitsPerSample,
    pcmData,
  };
}

export function trimSilencePcm(
  pcmData: Buffer,
  bitsPerSample: number,
  thresholdRatio = 0.015
): Buffer {
  if (bitsPerSample !== 16 || pcmData.length < 4) {
    return pcmData;
  }

  const maxAmp = 32767;
  const threshold = Math.max(1, Math.floor(maxAmp * thresholdRatio));
  const totalSamples = Math.floor(pcmData.length / 2);

  let startSample = 0;
  while (startSample < totalSamples) {
    const sample = Math.abs(pcmData.readInt16LE(startSample * 2));
    if (sample > threshold) break;
    startSample++;
  }

  let endSample = totalSamples - 1;
  while (endSample > startSample) {
    const sample = Math.abs(pcmData.readInt16LE(endSample * 2));
    if (sample > threshold) break;
    endSample--;
  }

  if (startSample >= endSample) {
    return Buffer.alloc(0);
  }

  const padSamples = Math.min(startSample, 240);
  const safeStartSample = Math.max(0, startSample - padSamples);
  const safeEndSample = Math.min(totalSamples, endSample + padSamples + 1);

  return Buffer.from(pcmData.subarray(safeStartSample * 2, safeEndSample * 2));
}

export function createWavFromPcm(
  pcmChunks: Buffer[],
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const validChunks = pcmChunks.filter((c) => c && c.length > 0);
  const totalPcmBytes = validChunks.reduce((sum, c) => sum + c.length, 0);
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0, "ascii");
  header.writeUInt32LE(36 + totalPcmBytes, 4);
  header.write("WAVE", 8, "ascii");
  header.write("fmt ", 12, "ascii");
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write("data", 36, "ascii");
  header.writeUInt32LE(totalPcmBytes, 40);

  return Buffer.concat([header, ...validChunks]);
}

export function createSilencePcm(
  durationMs: number,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16
): Buffer {
  const bytesPerSample = (numChannels * bitsPerSample) / 8;
  const numSamples = Math.max(0, Math.round((sampleRate * durationMs) / 1000));
  return Buffer.alloc(numSamples * bytesPerSample, 0);
}
