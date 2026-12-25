import { AudioBitrate, AudioFormat, Id3Tags, MediaType, VideoResolution } from '../types';

/**
 * Format bytes into readable string (e.g. 8.4 MB)
 */
export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
}

/**
 * Format speed in bytes/sec to readable string (e.g. 4.2 MB/s)
 */
export function formatSpeed(bytesPerSec: number): string {
  if (bytesPerSec <= 0) return '0 KB/s';
  if (bytesPerSec < 1024 * 1024) {
    return `${(bytesPerSec / 1024).toFixed(0)} KB/s`;
  }
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

/**
 * Format seconds into mm:ss or hh:mm:ss
 */
export function formatDuration(seconds: number): string {
  if (!seconds || isNaN(seconds) || seconds < 0) return '0:00';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Calculate expected file size based on bitrate and media type
 */
export function estimateAudioSize(
  durationSeconds: number,
  bitrateKbps: AudioBitrate,
  mediaType: MediaType = 'audio',
  resolution: VideoResolution = '1080p'
): number {
  if (mediaType === 'video') {
    const resBitrates: Record<VideoResolution, number> = {
      '1080p': 3500, // kbps
      '720p': 2000,
      '480p': 1000,
      '360p': 600,
    };
    const totalVideoBits = durationSeconds * (resBitrates[resolution] || 2500) * 1000;
    return Math.round(totalVideoBits / 8) + 512 * 1024;
  }

  // Audio calculation
  const bits = durationSeconds * bitrateKbps * 1000;
  return Math.round(bits / 8) + 128 * 1024;
}

/**
 * Hash string to a number seed for deterministic music generation
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Synthesizes a real, rich audio track preview using Web Audio OfflineAudioContext
 * Returns an AudioBuffer with soothing harmonic music (chords, melody, ambient sound)
 */
export async function synthesizeTrackAudio(
  title: string,
  artist: string,
  durationSec = 20, // Render 20s high quality audio loop for the downloaded file
  sampleRate = 44100
): Promise<AudioBuffer> {
  const seed = hashString(title + artist);
  const totalSamples = Math.floor(durationSec * sampleRate);

  const offlineCtx = new (window.OfflineAudioContext || (window as unknown as { webkitOfflineAudioContext: typeof OfflineAudioContext }).webkitOfflineAudioContext)(
    2,
    totalSamples,
    sampleRate
  );

  // Musical scales (pentatonic / chill minor)
  const rootFreqs = [220, 261.63, 196, 174.61, 246.94]; // A3, C4, G3, F3, B3
  const root = rootFreqs[seed % rootFreqs.length];
  const chordOffsets = [
    [0, 3, 7, 10], // Minor 7th
    [0, 4, 7, 11], // Major 7th
    [0, 5, 7, 12], // Sus4 octave
    [0, 2, 7, 9],  // Add9
  ];
  const chord = chordOffsets[(seed >> 2) % chordOffsets.length];

  // Master Gain & Limiter
  const masterGain = offlineCtx.createGain();
  masterGain.gain.setValueAtTime(0.5, 0);
  masterGain.connect(offlineCtx.destination);

  // Reverb simulation via delay and feedback
  const delay = offlineCtx.createDelay();
  delay.delayTime.value = 0.28;
  const feedback = offlineCtx.createGain();
  feedback.gain.value = 0.35;
  delay.connect(feedback);
  feedback.connect(delay);
  feedback.connect(masterGain);

  // 1. Ambient Warm Pad Chords
  chord.forEach((semitones, idx) => {
    const freq = root * Math.pow(2, semitones / 12);
    const osc = offlineCtx.createOscillator();
    osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, 0);

    const padGain = offlineCtx.createGain();
    padGain.gain.setValueAtTime(0.001, 0);
    padGain.gain.linearRampToValueAtTime(0.08, 2);
    padGain.gain.setValueAtTime(0.08, durationSec - 2);
    padGain.gain.linearRampToValueAtTime(0.001, durationSec);

    osc.connect(padGain);
    padGain.connect(masterGain);
    padGain.connect(delay);

    osc.start(0);
    osc.stop(durationSec);
  });

  // 2. Melodic Pluck Pattern
  const bpm = 85 + (seed % 35); // 85 - 120 bpm
  const beatDuration = 60 / bpm;
  const totalBeats = Math.floor(durationSec / beatDuration);

  for (let b = 0; b < totalBeats; b++) {
    const time = b * beatDuration;
    if (b % 2 === 0 || (seed + b) % 3 === 0) {
      const noteDegree = (seed + b * 3) % chord.length;
      const noteFreq = root * 2 * Math.pow(2, chord[noteDegree] / 12);

      const pluck = offlineCtx.createOscillator();
      pluck.type = 'triangle';
      pluck.frequency.setValueAtTime(noteFreq, time);

      const pluckGain = offlineCtx.createGain();
      pluckGain.gain.setValueAtTime(0.0001, time);
      pluckGain.gain.linearRampToValueAtTime(0.12, time + 0.02);
      pluckGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.45);

      pluck.connect(pluckGain);
      pluckGain.connect(masterGain);
      pluckGain.connect(delay);

      pluck.start(time);
      pluck.stop(time + 0.5);
    }

    // Gentle kick drum on beat 1 and 3
    if (b % 4 === 0 || b % 4 === 2) {
      const kick = offlineCtx.createOscillator();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(120, time);
      kick.frequency.exponentialRampToValueAtTime(45, time + 0.12);

      const kickGain = offlineCtx.createGain();
      kickGain.gain.setValueAtTime(0.22, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);

      kick.connect(kickGain);
      kickGain.connect(masterGain);

      kick.start(time);
      kick.stop(time + 0.2);
    }
  }

  return await offlineCtx.startRendering();
}

/**
 * Resolve the actual file extension that matches a Blob's real MIME type
 * so saved files always open properly in external media players.
 */
export function getExtensionFromMime(
  mimeType: string | undefined,
  fallback: AudioFormat = 'mp3'
): string {
  const lower = (mimeType || '').toLowerCase();
  if (lower.includes('video/webm')) return 'webm';
  if (lower.includes('video/mp4')) return 'mp4';
  if (lower.includes('audio/wav') || lower.includes('audio/x-wav') || lower.includes('audio/wave')) return 'wav';
  if (lower.includes('audio/mpeg') || lower.includes('audio/mp3')) return 'mp3';
  if (lower.includes('audio/mp4') || lower.includes('audio/m4a') || lower.includes('audio/aac')) return 'm4a';
  if (lower.includes('audio/flac')) return 'flac';
  if (lower.includes('audio/ogg') || lower.includes('opus')) return 'ogg';
  return fallback;
}

/**
 * Builds a spec-compliant RIFF LIST/INFO metadata chunk for WAV files.
 * Unlike prepending an ID3 header (which breaks RIFF playback), LIST/INFO
 * lives cleanly after the `data` chunk and is supported by WAV decoders.
 */
function createWavInfoChunk(tags?: Id3Tags): Uint8Array {
  if (!tags) return new Uint8Array(0);

  const encoder = new TextEncoder();
  const entries: Array<[string, string]> = [];
  if (tags.title) entries.push(['INAM', tags.title]);
  if (tags.artist) entries.push(['IART', tags.artist]);
  if (tags.album) entries.push(['IPRD', tags.album]);
  if (tags.year) entries.push(['ICRD', tags.year]);
  if (tags.genre) entries.push(['IGNR', tags.genre]);

  if (entries.length === 0) return new Uint8Array(0);

  const subchunks: Uint8Array[] = [];
  let infoBodySize = 4; // "INFO"

  for (const [id, rawValue] of entries) {
    const valueBytes = encoder.encode(rawValue);
    const dataLength = valueBytes.length + 1; // null-terminated
    const paddedLength = dataLength + (dataLength % 2); // word-aligned
    const chunk = new Uint8Array(8 + paddedLength);

    for (let i = 0; i < 4; i++) chunk[i] = id.charCodeAt(i);
    const view = new DataView(chunk.buffer);
    view.setUint32(4, dataLength, true);
    chunk.set(valueBytes, 8);
    // trailing null & pad byte are already 0

    subchunks.push(chunk);
    infoBodySize += chunk.length;
  }

  const listChunk = new Uint8Array(8 + infoBodySize);
  const view = new DataView(listChunk.buffer);
  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) listChunk[offset + i] = str.charCodeAt(i);
  };

  writeAscii(0, 'LIST');
  view.setUint32(4, infoBodySize, true);
  writeAscii(8, 'INFO');

  let offset = 12;
  for (const sub of subchunks) {
    listChunk.set(sub, offset);
    offset += sub.length;
  }

  return listChunk;
}

/**
 * Converts an AudioBuffer into a valid, universally playable RIFF/WAVE Blob
 * starting strictly with `RIFF` at byte 0 and optional trailing INFO tags.
 */
export function audioBufferToBlob(
  audioBuffer: AudioBuffer,
  _format: AudioFormat = 'wav',
  tags?: Id3Tags
): Blob {
  const numChannels = audioBuffer.numberOfChannels;
  const sampleRate = audioBuffer.sampleRate;
  const formatCode = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const left = audioBuffer.getChannelData(0);
  const right = numChannels > 1 ? audioBuffer.getChannelData(1) : left;
  const length = left.length;
  const dataByteLength = length * blockAlign;

  const infoChunk = createWavInfoChunk(tags);
  const wavBuffer = new ArrayBuffer(44 + dataByteLength + infoChunk.length);
  const view = new DataView(wavBuffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  // RIFF size = total file bytes - 8
  view.setUint32(4, 36 + dataByteLength + infoChunk.length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true); // Subchunk1Size
  view.setUint16(20, formatCode, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true); // ByteRate
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, dataByteLength, true);

  // Write interleaved 16-bit PCM samples with clamp
  let offset = 44;
  for (let i = 0; i < length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const channelData = ch === 0 ? left : ch === 1 ? right : audioBuffer.getChannelData(ch);
      const sample = Math.max(-1, Math.min(1, channelData[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  if (infoChunk.length > 0) {
    new Uint8Array(wavBuffer, offset, infoChunk.length).set(infoChunk);
  }

  // Always use accurate MIME type matching the actual RIFF/WAVE container bytes
  return new Blob([wavBuffer], { type: 'audio/wav' });
}

/**
 * Picks the best MediaRecorder MIME type supported by the current browser.
 */
function pickSupportedVideoMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return undefined;
  }
  const candidates = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type));
}

/**
 * Synthesizes a valid playable video clip (WebM or MP4 depending on browser support)
 * with an animated audio visualizer & cover card. Never hangs or disguises an image as video.
 */
export async function synthesizeTrackVideo(
  title: string,
  artist: string,
  durationSec = 4,
  resolution: VideoResolution = '720p'
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const dims: Record<VideoResolution, { w: number; h: number }> = {
    '1080p': { w: 1280, h: 720 }, // Keep encoding fast & responsive in-browser
    '720p': { w: 1280, h: 720 },
    '480p': { w: 854, h: 480 },
    '360p': { w: 640, h: 360 },
  };
  const { w, h } = dims[resolution] || dims['720p'];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable in this browser.');
  }

  const drawFrame = (progress: number) => {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(1, '#020617');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle ambient glow
    const glow = ctx.createRadialGradient(w / 2, h * 0.62, 10, w / 2, h * 0.62, w * 0.35);
    glow.addColorStop(0, 'rgba(244, 63, 94, 0.18)');
    glow.addColorStop(1, 'rgba(244, 63, 94, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Audio Visualizer Bars
    const numBars = 40;
    const barW = Math.max(4, Math.floor(w / (numBars * 2)));
    const spacing = Math.max(3, Math.floor(barW * 0.45));
    const totalBarsW = numBars * (barW + spacing);
    const startX = (w - totalBarsW) / 2;
    const centerY = h * 0.65;

    for (let i = 0; i < numBars; i++) {
      const freq = Math.sin(progress * Math.PI * 4 + i * 0.4) * 0.5 + 0.5;
      const barH = 14 + freq * (h * 0.26);
      const x = startX + i * (barW + spacing);
      const y = centerY - barH / 2;

      ctx.fillStyle = i % 2 === 0 ? '#f43f5e' : '#fb7185';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, barW, barH, [4, 4, 4, 4]);
      } else {
        ctx.rect(x, y, barW, barH);
      }
      ctx.fill();
    }

    // Artist & Title Text (truncated safely)
    const displayTitle = title.length > 42 ? `${title.slice(0, 39)}...` : title;
    const displayArtist = artist.length > 48 ? `${artist.slice(0, 45)}...` : artist;

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold ${Math.round(h * 0.055)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(displayTitle, w / 2, h * 0.35);

    ctx.fillStyle = '#94a3b8';
    ctx.font = `${Math.round(h * 0.035)}px 'Plus Jakarta Sans', sans-serif`;
    ctx.fillText(displayArtist, w / 2, h * 0.43);

    // Resolution badge
    ctx.fillStyle = 'rgba(244, 63, 94, 0.2)';
    ctx.fillRect(w / 2 - 70, h * 0.2, 140, 30);
    ctx.fillStyle = '#fb7185';
    ctx.font = `600 ${Math.round(h * 0.022)}px 'JetBrains Mono', monospace`;
    ctx.fillText(`${resolution.toUpperCase()} PREVIEW`, w / 2, h * 0.2 + 21);
  };

  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    throw new Error('Browser video recording (MediaRecorder) is not supported.');
  }

  // Paint initial frame so stream has valid pixels immediately
  drawFrame(0);

  const fps = 24;
  const clipSeconds = Math.max(2, Math.min(4, durationSec));
  const totalFrames = Math.round(clipSeconds * fps);
  const stream = canvas.captureStream(fps);
  const selectedMime = pickSupportedVideoMimeType();

  let recorder: MediaRecorder;
  try {
    recorder = selectedMime
      ? new MediaRecorder(stream, { mimeType: selectedMime })
      : new MediaRecorder(stream);
  } catch {
    recorder = new MediaRecorder(stream);
  }

  const chunks: Blob[] = [];
  let intervalId: number | undefined;
  let timeoutId: number | undefined;
  let settled = false;

  const cleanup = () => {
    if (intervalId !== undefined) clearInterval(intervalId);
    if (timeoutId !== undefined) clearTimeout(timeoutId);
    stream.getTracks().forEach((track) => track.stop());
  };

  return await new Promise<Blob>((resolve, reject) => {
    const finishError = (err: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err);
    };

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onerror = () => {
      finishError(new Error('Video encoder failed during preview recording.'));
    };

    recorder.onstop = () => {
      if (settled) return;
      settled = true;
      cleanup();

      if (chunks.length === 0) {
        reject(new Error('Video encoder produced an empty file.'));
        return;
      }

      const actualMime = recorder.mimeType || selectedMime || chunks[0].type || 'video/webm';
      const baseMime = actualMime.split(';')[0] || 'video/webm';
      resolve(new Blob(chunks, { type: baseMime }));
    };

    try {
      recorder.start(100);
    } catch {
      finishError(new Error('Could not start video encoder.'));
      return;
    }

    let frameCount = 0;
    intervalId = window.setInterval(() => {
      frameCount++;
      drawFrame(frameCount / totalFrames);
      if (frameCount >= totalFrames) {
        if (intervalId !== undefined) {
          clearInterval(intervalId);
          intervalId = undefined;
        }
        if (recorder.state !== 'inactive') {
          recorder.stop();
        }
      }
    }, Math.round(1000 / fps));

    // Hard safety timeout so encoding can never hang indefinitely
    timeoutId = window.setTimeout(() => {
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          finishError(new Error('Video encoding timed out.'));
        }
      } else {
        finishError(new Error('Video encoding timed out.'));
      }
    }, (clipSeconds + 6) * 1000);
  });
}

/**
 * Trigger file download directly in browser with generous URL lifetime
 * so large video or ZIP downloads are never revoked mid-save.
 */
export function triggerFileDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

/**
 * Format filename according to pattern e.g. "Daft Punk - Get Lucky.wav"
 */
export function buildFilename(
  tags: Id3Tags,
  extension = 'wav',
  pattern = '{artist} - {title}'
): string {
  let name = pattern
    .replace('{artist}', tags.artist || 'Unknown Artist')
    .replace('{title}', tags.title || 'Untitled Track')
    .replace('{album}', tags.album || 'Unknown Album');

  // Sanitize illegal filename characters
  name = name.replace(/[<>:"/\\|?*]/g, '').trim();
  if (!name) name = 'media_track';
  const cleanExt = extension.replace(/^\./, '') || 'wav';
  return `${name}.${cleanExt}`;
}


