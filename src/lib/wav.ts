/** 녹음한 소리를 AI에게 보낼 WAV(16kHz, 한 채널, 16비트)로 바꾼다. */

export const WAV_SAMPLE_RATE = 16000;
/** 한 번에 보낼 수 있는 녹음 길이. 서버 기능의 MAX_AUDIO_LENGTH와 맞춘다. */
export const MAX_RECORD_SECONDS = 20;

const WAV_HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;
const PCM_FORMAT = 1;
const INT16_MAX = 0x7fff;
/** 이보다 조용하면 아무 말도 하지 않은 것으로 본다 (최대 크기 1 기준) */
const SILENCE_PEAK = 0.01;
const BASE64_CHUNK = 0x8000;

/** 여러 채널을 한 채널로 합친다. */
export function mixToMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 0) return new Float32Array(0);
  if (channels.length === 1) return channels[0];
  const mono = new Float32Array(channels[0].length);
  for (const channel of channels) {
    for (let i = 0; i < mono.length; i += 1) mono[i] += channel[i] / channels.length;
  }
  return mono;
}

/** 샘플 수를 줄인다. 구간 평균을 써서 높은 소리가 잡음으로 접히는 것을 줄인다. */
export function downsample(samples: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate <= toRate) return samples;
  const ratio = fromRate / toRate;
  const result = new Float32Array(Math.floor(samples.length / ratio));
  for (let i = 0; i < result.length; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(Math.floor((i + 1) * ratio), samples.length);
    let sum = 0;
    for (let j = start; j < end; j += 1) sum += samples[j];
    result[i] = sum / Math.max(end - start, 1);
  }
  return result;
}

export function isSilent(samples: Float32Array): boolean {
  for (const sample of samples) {
    if (Math.abs(sample) > SILENCE_PEAK) return false;
  }
  return true;
}

export function encodeWav(samples: Float32Array, sampleRate: number): Uint8Array {
  const dataBytes = samples.length * BYTES_PER_SAMPLE;
  const buffer = new ArrayBuffer(WAV_HEADER_BYTES + dataBytes);
  const view = new DataView(buffer);
  const writeText = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i));
  };

  writeText(0, 'RIFF');
  view.setUint32(4, WAV_HEADER_BYTES - 8 + dataBytes, true);
  writeText(8, 'WAVE');
  writeText(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, PCM_FORMAT, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  writeText(36, 'data');
  view.setUint32(40, dataBytes, true);

  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(WAV_HEADER_BYTES + i * BYTES_PER_SAMPLE, Math.round(clamped * INT16_MAX), true);
  }
  return new Uint8Array(buffer);
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += BASE64_CHUNK) {
    binary += String.fromCharCode(...bytes.subarray(i, i + BASE64_CHUNK));
  }
  return btoa(binary);
}

/**
 * 녹음을 보낼 수 있는 WAV(base64)로 만든다.
 * 아무 소리도 없으면 null.
 */
export function toWavBase64(channels: Float32Array[], sampleRate: number): string | null {
  const rate = Math.min(sampleRate, WAV_SAMPLE_RATE);
  const samples = downsample(mixToMono(channels), sampleRate, rate).subarray(
    0,
    rate * MAX_RECORD_SECONDS,
  );
  if (samples.length === 0 || isSilent(samples)) return null;
  return bytesToBase64(encodeWav(samples, rate));
}
