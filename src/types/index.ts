export type PlatformType = 'youtube' | 'spotify' | 'soundcloud' | 'tiktok' | 'bandcamp' | 'generic';

export type MediaType = 'audio' | 'video';

export type AudioBitrate = 320 | 256 | 192 | 128 | 64;

export type VideoResolution = '1080p' | '720p' | '480p' | '360p';

export type AudioFormat = 'mp3' | 'm4a' | 'wav' | 'flac' | 'opus' | 'mp4';

export type DownloadSpeedLimit = 'unlimited' | '10mb' | '4mb' | '1.5mb' | '512kb';

export type SupportedLanguage = 'en' | 'es' | 'fr' | 'de' | 'pt' | 'ja' | 'zh' | 'ar' | 'hu';

export interface SpeedLimitOption {
  id: DownloadSpeedLimit;
  label: string;
  bytesPerSec: number; // 0 for unlimited
  description: string;
}

export type ItemStatus =
  | 'queued'
  | 'fetching'
  | 'downloading'
  | 'converting'
  | 'completed'
  | 'error'
  | 'paused';

export interface Id3Tags {
  title: string;
  artist: string;
  album: string;
  year: string;
  genre: string;
  trackNumber?: number;
}

export type ServerType = 'cobalt' | 'generic-json' | 'metadata-oembed' | 'local';

export type ServerHealthStatus = 'unknown' | 'online' | 'degraded' | 'offline';

export interface DownloadServer {
  id: string;
  name: string;
  url: string;
  type: ServerType;
  enabled: boolean;
  priority: number;
  isBuiltIn?: boolean;
}

export interface ServerRuntimeState {
  status: ServerHealthStatus;
  latencyMs?: number;
  lastCheckedAt?: number;
  lastError?: string;
  consecutiveFailures: number;
}

export interface DownloadItem {
  id: string;
  url: string;
  videoId: string;
  title: string;
  channel: string;
  platform: PlatformType;
  mediaType: MediaType;
  videoResolution?: VideoResolution;
  duration: number; // seconds
  durationFormatted: string;
  thumbnailUrl: string;
  viewCount?: string;
  playlistId?: string;
  playlistName?: string;
  
  // Settings per item
  quality: AudioBitrate;
  format: AudioFormat;
  sampleRate: 44100 | 48000;
  volumeBoost: number; // 100 = 1.0
  trimStart?: number;
  trimEnd?: number;
  id3Tags: Id3Tags;

  // Processing state
  status: ItemStatus;
  progress: number; // 0 - 100
  bytesDownloaded: number;
  totalBytes: number;
  currentSpeedBytesPerSec: number;
  etaSeconds: number;
  errorMessage?: string;
  usedServerName?: string;

  // Output
  audioBlob?: Blob;
  videoBlob?: Blob;
  downloadUrl?: string;
  completedAt?: number;
}

export interface PlaylistData {
  id: string;
  title: string;
  channel: string;
  platform: PlatformType;
  itemCount: number;
  totalDurationFormatted: string;
  thumbnailUrl: string;
  description: string;
  tracks: Omit<DownloadItem, 'status' | 'progress' | 'bytesDownloaded' | 'totalBytes' | 'currentSpeedBytesPerSec' | 'etaSeconds'>[];
}

export interface AppSettings {
  language: SupportedLanguage;
  defaultMediaType: MediaType;
  defaultQuality: AudioBitrate;
  defaultVideoResolution: VideoResolution;
  defaultFormat: AudioFormat;
  speedLimit: DownloadSpeedLimit;
  maxConcurrent: number;
  autoDownloadOnFinish: boolean;
  normalizeAudio: boolean;
  embedCoverArt: boolean;
  outputNamingPattern: string; // e.g. "{artist} - {title}"
  autoFailover: boolean;
  servers: DownloadServer[];
}

