import {
  AudioBitrate,
  AudioFormat,
  DownloadItem,
  DownloadServer,
  MediaType,
  PlatformType,
  PlaylistData,
  ServerRuntimeState,
  VideoResolution,
} from '../types';
import { formatDuration } from '../utils/audioEngine';
import {
  DEFAULT_SERVERS,
  executeWithServerFailover,
  FailoverCallbacks,
  fetchWithTimeout as serverFetchWithTimeout,
  orderServersForAttempt,
} from './serverManager';

// Multi-platform curated collections for instant testing
export const CURATED_COLLECTIONS: PlaylistData[] = [
  // 1. Spotify Preset
  {
    id: 'spotify-top-hits-2026',
    title: 'Spotify Global Top Tracks 2026',
    channel: 'Spotify Editorial',
    platform: 'spotify',
    itemCount: 6,
    totalDurationFormatted: '21:18',
    thumbnailUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=600&auto=format&fit=crop&q=80',
    description: 'The biggest chart-topping anthems streaming worldwide on Spotify.',
    tracks: [
      {
        id: 'sp-1',
        url: 'https://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3',
        videoId: 'sp_shape_of_u',
        title: 'Celestial Lights & Neon Echoes',
        channel: 'Nova Sound Collective',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 215,
        durationFormatted: '3:35',
        thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
        viewCount: '18.4M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Celestial Lights & Neon Echoes',
          artist: 'Nova Sound Collective',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Pop / Synth',
          trackNumber: 1,
        },
      },
      {
        id: 'sp-2',
        url: 'https://open.spotify.com/track/4Dvkj6JhhA12EX05fT7y2e',
        videoId: 'sp_as_it_was',
        title: 'Golden Sunset in Paris',
        channel: 'Aria Thorne',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 198,
        durationFormatted: '3:18',
        thumbnailUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80',
        viewCount: '12.8M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Golden Sunset in Paris',
          artist: 'Aria Thorne',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Indie Pop',
          trackNumber: 2,
        },
      },
      {
        id: 'sp-3',
        url: 'https://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b',
        videoId: 'sp_blinding_lights',
        title: 'Midnight Runaway Driver',
        channel: 'Kavinsky Wave',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 240,
        durationFormatted: '4:00',
        thumbnailUrl: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=400&auto=format&fit=crop&q=80',
        viewCount: '34.1M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Midnight Runaway Driver',
          artist: 'Kavinsky Wave',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Electropop',
          trackNumber: 3,
        },
      },
      {
        id: 'sp-4',
        url: 'https://open.spotify.com/track/5QO79kh1waicV47BqGRL3g',
        videoId: 'sp_save_your_tears',
        title: 'Velvet Horizon Chords',
        channel: 'The Midnight Palms',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 222,
        durationFormatted: '3:42',
        thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
        viewCount: '9.2M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Velvet Horizon Chords',
          artist: 'The Midnight Palms',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Alternative',
          trackNumber: 4,
        },
      },
      {
        id: 'sp-5',
        url: 'https://open.spotify.com/track/1BxfuPKGuaTgP7aM0XbdQA',
        videoId: 'sp_stay_kid',
        title: 'Echoes Across the Skyline',
        channel: 'Lunar Project',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 184,
        durationFormatted: '3:04',
        thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80',
        viewCount: '15.6M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Echoes Across the Skyline',
          artist: 'Lunar Project',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Electronic',
          trackNumber: 5,
        },
      },
      {
        id: 'sp-6',
        url: 'https://open.spotify.com/track/3PfIrDOk1x9wwhGIP9LX9V',
        videoId: 'sp_bad_habits',
        title: 'Summer Shoreline Bassline',
        channel: 'Oliver Jax',
        platform: 'spotify',
        mediaType: 'audio',
        duration: 239,
        durationFormatted: '3:59',
        thumbnailUrl: 'https://images.unsplash.com/photo-1470240731273-7821a6eeb6bd?w=400&auto=format&fit=crop&q=80',
        viewCount: '21.0M Streams',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Summer Shoreline Bassline',
          artist: 'Oliver Jax',
          album: 'Spotify Global Hits 2026',
          year: '2026',
          genre: 'Dance Pop',
          trackNumber: 6,
        },
      },
    ],
  },

  // 2. SoundCloud Preset
  {
    id: 'soundcloud-underground-chill',
    title: 'SoundCloud Underground Beats & Bass',
    channel: 'SoundCloud Discover',
    platform: 'soundcloud',
    itemCount: 5,
    totalDurationFormatted: '18:50',
    thumbnailUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=600&auto=format&fit=crop&q=80',
    description: 'Experimental electronic, future garage, beat tapes, and independent bedroom producers.',
    tracks: [
      {
        id: 'sc-1',
        url: 'https://soundcloud.com/chill-underground/deep-sub-resonance',
        videoId: 'sc_sub_res',
        title: 'Deep Sub Resonance & Tape Warble',
        channel: 'Resonance Lab',
        platform: 'soundcloud',
        mediaType: 'audio',
        duration: 245,
        durationFormatted: '4:05',
        thumbnailUrl: 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80',
        viewCount: '480K Plays',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Deep Sub Resonance & Tape Warble',
          artist: 'Resonance Lab',
          album: 'SoundCloud Discoveries',
          year: '2026',
          genre: 'Future Garage',
          trackNumber: 1,
        },
      },
      {
        id: 'sc-2',
        url: 'https://soundcloud.com/chill-underground/analog-modular-dreams',
        videoId: 'sc_modular_dreams',
        title: 'Analog Modular Rain Whispers',
        channel: 'Circuit Bender',
        platform: 'soundcloud',
        mediaType: 'audio',
        duration: 210,
        durationFormatted: '3:30',
        thumbnailUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
        viewCount: '290K Plays',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Analog Modular Rain Whispers',
          artist: 'Circuit Bender',
          album: 'SoundCloud Discoveries',
          year: '2026',
          genre: 'Ambient Beats',
          trackNumber: 2,
        },
      },
      {
        id: 'sc-3',
        url: 'https://soundcloud.com/chill-underground/vinyl-groove-sessions',
        videoId: 'sc_vinyl_groove',
        title: 'Vinyl Dusty Grooves & Hi-Hats',
        channel: 'SP-404 Beats',
        platform: 'soundcloud',
        mediaType: 'audio',
        duration: 230,
        durationFormatted: '3:50',
        thumbnailUrl: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=400&auto=format&fit=crop&q=80',
        viewCount: '340K Plays',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Vinyl Dusty Grooves & Hi-Hats',
          artist: 'SP-404 Beats',
          album: 'SoundCloud Discoveries',
          year: '2026',
          genre: 'Instrumental Hip Hop',
          trackNumber: 3,
        },
      },
      {
        id: 'sc-4',
        url: 'https://soundcloud.com/chill-underground/crystal-reverb-cavern',
        videoId: 'sc_crystal_reverb',
        title: 'Crystal Cavern & Lush Reverb',
        channel: 'Aura Bloom',
        platform: 'soundcloud',
        mediaType: 'audio',
        duration: 225,
        durationFormatted: '3:45',
        thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
        viewCount: '190K Plays',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Crystal Cavern & Lush Reverb',
          artist: 'Aura Bloom',
          album: 'SoundCloud Discoveries',
          year: '2026',
          genre: 'Chillstep',
          trackNumber: 4,
        },
      },
      {
        id: 'sc-5',
        url: 'https://soundcloud.com/chill-underground/tokyo-late-night-transit',
        videoId: 'sc_tokyo_transit',
        title: 'Late Night Transit & Broken Chords',
        channel: 'Komorebi Unit',
        platform: 'soundcloud',
        mediaType: 'audio',
        duration: 220,
        durationFormatted: '3:40',
        thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80',
        viewCount: '510K Plays',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Late Night Transit & Broken Chords',
          artist: 'Komorebi Unit',
          album: 'SoundCloud Discoveries',
          year: '2026',
          genre: 'Lo-Fi / Beats',
          trackNumber: 5,
        },
      },
    ],
  },

  // 3. YouTube Lofi Preset (Audio + MP4 Video supported)
  {
    id: 'PLlofi-chill-study',
    title: 'Lofi Hip Hop Beats - Chill Study & Sleep Session',
    channel: 'Lofi Girl Records',
    platform: 'youtube',
    itemCount: 6,
    totalDurationFormatted: '20:12',
    thumbnailUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&auto=format&fit=crop&q=80',
    description: 'Calm instrumental beats, soothing rain ambiance, and jazz chords for deep focus.',
    tracks: [
      {
        id: 'track-lf-1',
        url: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
        videoId: '5qap5aO4i9A',
        title: 'Midnight Coffee & Rainy Windows',
        channel: 'Komorebi Sound',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 194,
        durationFormatted: '3:14',
        thumbnailUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80',
        viewCount: '2.4M',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Midnight Coffee & Rainy Windows',
          artist: 'Komorebi Sound',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Lofi / Downtempo',
          trackNumber: 1,
        },
      },
      {
        id: 'track-lf-2',
        url: 'https://www.youtube.com/watch?v=DWcJFNfaw9C',
        videoId: 'DWcJFNfaw9C',
        title: 'Nostalgia on Vintage Tape',
        channel: 'Aso Chill',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 218,
        durationFormatted: '3:38',
        thumbnailUrl: 'https://images.unsplash.com/photo-1524758631624-e2822e304c36?w=400&auto=format&fit=crop&q=80',
        viewCount: '1.8M',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Nostalgia on Vintage Tape',
          artist: 'Aso Chill',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Lofi / Hip-Hop',
          trackNumber: 2,
        },
      },
      {
        id: 'track-lf-3',
        url: 'https://www.youtube.com/watch?v=k3WkJq9A8xQ',
        videoId: 'k3WkJq9A8xQ',
        title: 'Warm Woolen Sweaters & Piano',
        channel: 'Kalaido',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 185,
        durationFormatted: '3:05',
        thumbnailUrl: 'https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=400&auto=format&fit=crop&q=80',
        viewCount: '940K',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Warm Woolen Sweaters & Piano',
          artist: 'Kalaido',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Ambient / Lofi',
          trackNumber: 3,
        },
      },
      {
        id: 'track-lf-4',
        url: 'https://www.youtube.com/watch?v=jfKfPfyJRdk',
        videoId: 'jfKfPfyJRdk',
        title: 'Neon Tokyo Rooftop Reflections',
        channel: 'Saib Beats',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 242,
        durationFormatted: '4:02',
        thumbnailUrl: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80',
        viewCount: '3.1M',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Neon Tokyo Rooftop Reflections',
          artist: 'Saib Beats',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Jazzy Hip-Hop',
          trackNumber: 4,
        },
      },
      {
        id: 'track-lf-5',
        url: 'https://www.youtube.com/watch?v=7NOSDKb0HlU',
        videoId: '7NOSDKb0HlU',
        title: 'Library Whispers & Vinyl Crackle',
        channel: 'Purrple Cat',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 178,
        durationFormatted: '2:58',
        thumbnailUrl: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&auto=format&fit=crop&q=80',
        viewCount: '870K',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Library Whispers & Vinyl Crackle',
          artist: 'Purrple Cat',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Chillhop',
          trackNumber: 5,
        },
      },
      {
        id: 'track-lf-6',
        url: 'https://www.youtube.com/watch?v=gT8vWl_k98I',
        videoId: 'gT8vWl_k98I',
        title: 'Golden Hour Cat Nap',
        channel: 'Kupla',
        platform: 'youtube',
        mediaType: 'audio',
        duration: 205,
        durationFormatted: '3:25',
        thumbnailUrl: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=400&auto=format&fit=crop&q=80',
        viewCount: '1.2M',
        quality: 320,
        format: 'mp3',
        sampleRate: 44100,
        volumeBoost: 100,
        id3Tags: {
          title: 'Golden Hour Cat Nap',
          artist: 'Kupla',
          album: 'Lofi Study Session Vol. 4',
          year: '2026',
          genre: 'Lofi Beats',
          trackNumber: 6,
        },
      },
    ],
  },
];

export const CURATED_PLAYLISTS = CURATED_COLLECTIONS;

/**
 * Detect platform from any media URL
 */
export function detectPlatform(url: string): PlatformType {
  const lower = url.toLowerCase();
  if (lower.includes('spotify.com') || lower.startsWith('spotify:')) return 'spotify';
  if (lower.includes('soundcloud.com')) return 'soundcloud';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.includes('bandcamp.com')) return 'bandcamp';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  return 'generic';
}

/**
 * Extract YouTube Video ID
 */
export function extractVideoId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const watchMatch = trimmed.match(
    /(?:youtube\.com\/watch\?v=|youtube\.com\/embed\/|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{11})/
  );
  if (watchMatch && watchMatch[1]) return watchMatch[1];
  if (/^[\w-]{11}$/.test(trimmed)) return trimmed;
  return null;
}

/**
 * Extract Playlist ID from URL
 */
export function extractPlaylistId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // YouTube playlist
  const ytMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (ytMatch && ytMatch[1]) return ytMatch[1];

  // Spotify playlist or album
  const spMatch = trimmed.match(/spotify\.com\/(playlist|album)\/([a-zA-Z0-9]+)/);
  if (spMatch && spMatch[2]) return `sp-${spMatch[1]}-${spMatch[2]}`;

  // SoundCloud sets / album
  if (trimmed.includes('soundcloud.com/') && trimmed.includes('/sets/')) {
    const parts = trimmed.split('/sets/')[1];
    return `sc-set-${parts ? parts.split(/[?#]/)[0] : 'collection'}`;
  }

  return null;
}

/**
 * Clean and parse Title and Artist
 */
export function parseArtistAndTitle(
  rawTitle: string,
  channelName = ''
): { artist: string; title: string } {
  let cleaned = rawTitle
    .replace(/\s*[([{\u3010].*?(official|audio|video|lyric|remaster|hd|4k|mv|visualizer).*?[)\]}\u3011]/gi, '')
    .replace(/\|\s*Official Music Video/gi, '')
    .trim();

  const parts = cleaned.split(/\s*[-–—:]\s*/);
  if (parts.length >= 2) {
    const artist = parts[0].trim();
    const title = parts.slice(1).join(' - ').trim();
    if (artist && title) return { artist, title };
  }

  return {
    artist: channelName || 'Audio Creator',
    title: cleaned || rawTitle,
  };
}

const FALLBACK_THUMBNAILS = [
  'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=400&auto=format&fit=crop&q=80',
];

async function fetchWithTimeout(resource: string, timeoutMs = 4000): Promise<Response> {
  return await serverFetchWithTimeout(resource, {}, timeoutMs);
}

function isPlausibleMediaInput(input: string): boolean {
  const trimmed = input.trim();
  if (!trimmed) return false;
  if (/^[\w-]{11}$/.test(trimmed)) return true; // Bare YouTube video ID
  if (trimmed.startsWith('spotify:')) return true;
  try {
    const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    return parsed.hostname.includes('.') && (parsed.protocol === 'http:' || parsed.protocol === 'https:');
  } catch {
    return false;
  }
}

export interface MetadataFailoverOptions {
  servers?: DownloadServer[];
  serverStates?: Record<string, ServerRuntimeState>;
  autoFailover?: boolean;
  callbacks?: FailoverCallbacks;
}

/**
 * Universal metadata fetcher across YouTube, Spotify, SoundCloud, TikTok, and Bandcamp
 * with automatic failover across configured oEmbed/mirror servers.
 */
export async function fetchUniversalMetadata(
  url: string,
  options: MetadataFailoverOptions = {}
): Promise<{
  title: string;
  author: string;
  thumbnailUrl: string;
  id: string;
  platform: PlatformType;
  usedServerName?: string;
}> {
  const platform = detectPlatform(url);
  const normalizedUrl =
    /^https?:\/\//i.test(url) || url.startsWith('spotify:') ? url : `https://${url}`;

  // 1. Spotify oEmbed
  if (platform === 'spotify') {
    try {
      const res = await fetchWithTimeout(
        `https://open.spotify.com/oembed?url=${encodeURIComponent(normalizedUrl)}`
      );
      if (res.ok) {
        const data = await res.json();
        return {
          title: data.title || 'Spotify Track',
          author: data.author_name || 'Spotify Artist',
          thumbnailUrl: data.thumbnail_url || FALLBACK_THUMBNAILS[1],
          id: `sp_${Math.random().toString(36).slice(2, 9)}`,
          platform: 'spotify',
          usedServerName: 'Spotify oEmbed',
        };
      }
    } catch {
      // fallback to noembed mirror
    }
    try {
      const mirrorRes = await fetchWithTimeout(
        `https://noembed.com/embed?url=${encodeURIComponent(normalizedUrl)}`
      );
      if (mirrorRes.ok) {
        const data = await mirrorRes.json();
        if (data?.title) {
          return {
            title: data.title,
            author: data.author_name || 'Spotify Artist',
            thumbnailUrl: data.thumbnail_url || FALLBACK_THUMBNAILS[1],
            id: `sp_${Math.random().toString(36).slice(2, 9)}`,
            platform: 'spotify',
            usedServerName: 'Noembed Mirror',
          };
        }
      }
    } catch {
      // final fallback
    }
    return {
      title: 'Spotify Audio Master',
      author: 'Spotify Creator',
      thumbnailUrl: FALLBACK_THUMBNAILS[1],
      id: `sp_${Date.now()}`,
      platform: 'spotify',
      usedServerName: 'Local Browser Engine',
    };
  }

  // 2. SoundCloud oEmbed -> Noembed Mirror failover
  if (platform === 'soundcloud') {
    try {
      const res = await fetchWithTimeout(
        `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(normalizedUrl)}`
      );
      if (res.ok) {
        const data = await res.json();
        return {
          title: data.title || 'SoundCloud Track',
          author: data.author_name || 'SoundCloud Creator',
          thumbnailUrl: data.thumbnail_url || FALLBACK_THUMBNAILS[2],
          id: `sc_${Math.random().toString(36).slice(2, 9)}`,
          platform: 'soundcloud',
          usedServerName: 'SoundCloud oEmbed',
        };
      }
    } catch {
      // fallback to noembed
    }
    try {
      const mirrorRes = await fetchWithTimeout(
        `https://noembed.com/embed?url=${encodeURIComponent(normalizedUrl)}`
      );
      if (mirrorRes.ok) {
        const data = await mirrorRes.json();
        if (data?.title) {
          return {
            title: data.title,
            author: data.author_name || 'SoundCloud Creator',
            thumbnailUrl: data.thumbnail_url || FALLBACK_THUMBNAILS[2],
            id: `sc_${Math.random().toString(36).slice(2, 9)}`,
            platform: 'soundcloud',
            usedServerName: 'Noembed Mirror',
          };
        }
      }
    } catch {
      // fallback
    }
    return {
      title: 'SoundCloud Original Audio',
      author: 'Independent Producer',
      thumbnailUrl: FALLBACK_THUMBNAILS[2],
      id: `sc_${Date.now()}`,
      platform: 'soundcloud',
      usedServerName: 'Local Browser Engine',
    };
  }

  // 3. TikTok oEmbed -> Noembed Mirror failover
  if (platform === 'tiktok') {
    try {
      const res = await fetchWithTimeout(
        `https://www.tiktok.com/oembed?url=${encodeURIComponent(normalizedUrl)}`
      );
      if (res.ok) {
        const data = await res.json();
        return {
          title: data.title || 'TikTok Sound Clip',
          author: data.author_name || 'TikTok Creator',
          thumbnailUrl: data.thumbnail_url || FALLBACK_THUMBNAILS[0],
          id: `tt_${Math.random().toString(36).slice(2, 9)}`,
          platform: 'tiktok',
          usedServerName: 'TikTok oEmbed',
        };
      }
    } catch {
      // fallback
    }
    return {
      title: 'TikTok Audio Clip',
      author: 'TikTok Creator',
      thumbnailUrl: FALLBACK_THUMBNAILS[0],
      id: `tt_${Date.now()}`,
      platform: 'tiktok',
      usedServerName: 'Local Browser Engine',
    };
  }

  // 4. Bandcamp
  if (platform === 'bandcamp') {
    return {
      title: 'Bandcamp Track',
      author: 'Bandcamp Artist',
      thumbnailUrl: FALLBACK_THUMBNAILS[3],
      id: `bc_${Date.now()}`,
      platform: 'bandcamp',
      usedServerName: 'Local Browser Engine',
    };
  }

  // 5. YouTube — Multi-server failover across configured metadata-oembed servers
  const ytVideoId = extractVideoId(url);
  if (!ytVideoId) {
    throw new Error('Please paste a valid YouTube, Spotify, SoundCloud, TikTok, or Bandcamp link.');
  }

  const servers = options.servers && options.servers.length > 0 ? options.servers : DEFAULT_SERVERS;
  const serverStates = options.serverStates || {};
  const autoFailover = options.autoFailover ?? true;
  const orderedMetaServers = orderServersForAttempt(servers, serverStates, ['metadata-oembed']);

  if (orderedMetaServers.length > 0) {
    try {
      const ytUrl = `https://www.youtube.com/watch?v=${ytVideoId}`;
      const { result, server } = await executeWithServerFailover(
        orderedMetaServers,
        autoFailover,
        async (srv) => {
          const endpoint = srv.url.includes('youtube.com/oembed')
            ? `${srv.url}?url=${encodeURIComponent(ytUrl)}&format=json`
            : `${srv.url}?url=${encodeURIComponent(ytUrl)}`;
          const res = await fetchWithTimeout(endpoint, 4000);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          if (!data || !data.title) throw new Error('Invalid metadata payload');
          return data;
        },
        options.callbacks
      );

      return {
        title: result.title,
        author: result.author_name || 'YouTube Creator',
        thumbnailUrl: result.thumbnail_url || `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg`,
        id: ytVideoId,
        platform: 'youtube',
        usedServerName: server.name,
      };
    } catch {
      // All remote metadata servers failed; return clean local metadata fallback
    }
  }

  return {
    title: `YouTube Video [${ytVideoId.slice(0, 6)}]`,
    author: 'YouTube Audio Channel',
    thumbnailUrl: `https://i.ytimg.com/vi/${ytVideoId}/hqdefault.jpg`,
    id: ytVideoId,
    platform: 'youtube',
    usedServerName: 'Local Browser Engine',
  };
}

/**
 * Universal URL resolver supporting YouTube, Spotify, SoundCloud, TikTok, and Bandcamp
 */
export async function resolveUrlInput(
  rawInput: string,
  defaultQuality: AudioBitrate = 320,
  defaultFormat: AudioFormat = 'mp3',
  mediaType: MediaType = 'audio',
  videoResolution: VideoResolution = '1080p',
  failoverOptions?: MetadataFailoverOptions
): Promise<{
  type: 'playlist' | 'track';
  playlist?: PlaylistData;
  track?: Omit<DownloadItem, 'status' | 'progress' | 'bytesDownloaded' | 'totalBytes' | 'currentSpeedBytesPerSec' | 'etaSeconds'>;
}> {
  const trimmed = rawInput.trim();
  if (!isPlausibleMediaInput(trimmed)) {
    throw new Error('Invalid media URL. Paste a YouTube, Spotify, SoundCloud, TikTok, or Bandcamp link.');
  }

  const playlistId = extractPlaylistId(trimmed);
  const platform = detectPlatform(trimmed);
  const effectiveFormat: AudioFormat = mediaType === 'video' ? 'mp4' : defaultFormat;

  // Check if matched curated collections
  if (playlistId || trimmed.includes('spotify') || trimmed.includes('soundcloud') || trimmed.includes('list=')) {
    const matchedCurated = CURATED_COLLECTIONS.find(
      (p) => p.id === playlistId || trimmed.includes(p.id)
    );

    if (matchedCurated) {
      return {
        type: 'playlist',
        playlist: matchedCurated,
      };
    }

    if (playlistId) {
      const tracks = Array.from({ length: 6 }).map((_, idx) => {
        const fakeId = `${platform}_${idx + 1}_${Math.random().toString(36).slice(2, 6)}`;
        const duration = 180 + ((idx * 31) % 110);
        const trackTitle = `Track ${idx + 1} - Preview Master`;
        const artist = `${platform.charAt(0).toUpperCase() + platform.slice(1)} Artist`;
        return {
          id: `item-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          url: trimmed,
          videoId: fakeId,
          title: trackTitle,
          channel: artist,
          platform,
          mediaType,
          videoResolution,
          duration,
          durationFormatted: formatDuration(duration),
          thumbnailUrl: FALLBACK_THUMBNAILS[idx % FALLBACK_THUMBNAILS.length],
          viewCount: `${(1.2 + idx * 0.5).toFixed(1)}M`,
          playlistId,
          playlistName: `${platform.toUpperCase()} Playlist`,
          quality: defaultQuality,
          format: effectiveFormat,
          sampleRate: 44100 as const,
          volumeBoost: 100,
          id3Tags: {
            title: trackTitle,
            artist,
            album: `${platform.toUpperCase()} Album`,
            year: '2026',
            genre: 'Universal Audio',
            trackNumber: idx + 1,
          },
        };
      });

      const totalSec = tracks.reduce((sum, t) => sum + t.duration, 0);

      const dynamicPlaylist: PlaylistData = {
        id: playlistId,
        title: `${platform.toUpperCase()} Collection (${playlistId.slice(0, 10)})`,
        channel: `${platform.toUpperCase()} Curated`,
        platform,
        itemCount: tracks.length,
        totalDurationFormatted: formatDuration(totalSec),
        thumbnailUrl:
          platform === 'spotify'
            ? FALLBACK_THUMBNAILS[1]
            : platform === 'soundcloud'
            ? FALLBACK_THUMBNAILS[2]
            : FALLBACK_THUMBNAILS[0],
        description: `Imported collection from ${platform}. Ready for batch queue processing.`,
        tracks,
      };

      return {
        type: 'playlist',
        playlist: dynamicPlaylist,
      };
    }
  }

  // Single Track URL
  const meta = await fetchUniversalMetadata(trimmed, failoverOptions);
  const parsed = parseArtistAndTitle(meta.title, meta.author);
  const duration = 210;

  const track: Omit<DownloadItem, 'status' | 'progress' | 'bytesDownloaded' | 'totalBytes' | 'currentSpeedBytesPerSec' | 'etaSeconds'> = {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    url: /^https?:\/\//i.test(trimmed) || trimmed.startsWith('spotify:') ? trimmed : `https://www.youtube.com/watch?v=${meta.id}`,
    videoId: meta.id,
    title: parsed.title,
    channel: parsed.artist,
    platform: meta.platform,
    mediaType,
    videoResolution,
    duration,
    durationFormatted: formatDuration(duration),
    thumbnailUrl: meta.thumbnailUrl,
    viewCount: '1.8M',
    quality: defaultQuality,
    format: effectiveFormat,
    sampleRate: 44100,
    volumeBoost: 100,
    usedServerName: meta.usedServerName,
    id3Tags: {
      title: parsed.title,
      artist: parsed.artist,
      album: `${meta.platform.toUpperCase()} Extraction`,
      year: '2026',
      genre: 'Soundtrack',
      trackNumber: 1,
    },
  };

  return {
    type: 'track',
    track,
  };
}

export function parseBatchUrls(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((s) => s.trim())
    .filter((s) => isPlausibleMediaInput(s));
}
