import {
  AudioBitrate,
  AudioFormat,
  DownloadServer,
  MediaType,
  ServerRuntimeState,
  VideoResolution,
} from '../types';

export const LOCAL_ENGINE_URL = 'local://browser-engine';

export const DEFAULT_SERVERS: DownloadServer[] = [
  {
    id: 'srv-youtube-oembed',
    name: 'YouTube oEmbed Primary',
    url: 'https://www.youtube.com/oembed',
    type: 'metadata-oembed',
    enabled: true,
    priority: 1,
    isBuiltIn: true,
  },
  {
    id: 'srv-noembed-mirror',
    name: 'Noembed Mirror',
    url: 'https://noembed.com/embed',
    type: 'metadata-oembed',
    enabled: true,
    priority: 2,
    isBuiltIn: true,
  },
  {
    id: 'srv-local-engine',
    name: 'Local Browser Engine',
    url: LOCAL_ENGINE_URL,
    type: 'local',
    enabled: true,
    priority: 99,
    isBuiltIn: true,
  },
];

export function createDefaultServerStates(servers: DownloadServer[]): Record<string, ServerRuntimeState> {
  const states: Record<string, ServerRuntimeState> = {};
  for (const s of servers) {
    states[s.id] = {
      status: s.type === 'local' ? 'online' : 'unknown',
      latencyMs: s.type === 'local' ? 1 : undefined,
      consecutiveFailures: 0,
    };
  }
  return states;
}

export function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('local://')) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isValidServerUrl(raw: string): boolean {
  const normalized = normalizeServerUrl(raw);
  if (!normalized) return false;
  if (normalized === LOCAL_ENGINE_URL) return true;
  try {
    const parsed = new URL(normalized);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export async function fetchWithTimeout(
  resource: string,
  options: RequestInit = {},
  timeoutMs = 4500
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(resource, { ...options, signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Performs a real health check against a server endpoint and measures latency.
 */
export async function probeServer(
  server: DownloadServer,
  timeoutMs = 4500
): Promise<ServerRuntimeState> {
  const now = Date.now();

  if (server.type === 'local' || server.url === LOCAL_ENGINE_URL) {
    return {
      status: 'online',
      latencyMs: 1,
      lastCheckedAt: now,
      consecutiveFailures: 0,
    };
  }

  const start = performance.now();
  try {
    let targetUrl = server.url;
    if (server.type === 'metadata-oembed') {
      const sample = encodeURIComponent('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
      targetUrl = server.url.includes('youtube.com/oembed')
        ? `${server.url}?url=${sample}&format=json`
        : `${server.url}?url=${sample}`;
    } else if (server.type === 'cobalt') {
      targetUrl = `${normalizeServerUrl(server.url)}/`;
    }

    const res = await fetchWithTimeout(
      targetUrl,
      { method: 'GET', headers: { Accept: 'application/json, text/plain, */*' } },
      timeoutMs
    );

    const latencyMs = Math.max(1, Math.round(performance.now() - start));

    if (res.ok) {
      return {
        status: latencyMs > 2500 ? 'degraded' : 'online',
        latencyMs,
        lastCheckedAt: now,
        consecutiveFailures: 0,
      };
    }

    // 405 Method Not Allowed on GET still indicates the remote API host is alive and reachable
    if (res.status === 405 && (server.type === 'cobalt' || server.type === 'generic-json')) {
      return {
        status: latencyMs > 2500 ? 'degraded' : 'online',
        latencyMs,
        lastCheckedAt: now,
        consecutiveFailures: 0,
      };
    }

    return {
      status: 'offline',
      latencyMs,
      lastCheckedAt: now,
      lastError: `HTTP ${res.status}`,
      consecutiveFailures: 1,
    };
  } catch (err: unknown) {
    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    const message =
      err instanceof Error
        ? err.name === 'AbortError'
          ? 'Timeout'
          : err.message || 'Unreachable'
        : 'Unreachable';

    return {
      status: 'offline',
      latencyMs,
      lastCheckedAt: now,
      lastError: message,
      consecutiveFailures: 1,
    };
  }
}

/**
 * Sorts enabled servers by health & configured priority:
 * healthy/degraded/unknown come first; offline servers are tried last for recovery.
 */
export function orderServersForAttempt(
  servers: DownloadServer[],
  states: Record<string, ServerRuntimeState>,
  allowedTypes: DownloadServer['type'][]
): DownloadServer[] {
  const rank = (status: ServerRuntimeState['status'] | undefined) => {
    if (status === 'online') return 0;
    if (status === 'unknown' || !status) return 1;
    if (status === 'degraded') return 2;
    return 3; // offline — try last in case it recovered
  };

  return servers
    .filter((s) => s.enabled && allowedTypes.includes(s.type))
    .slice()
    .sort((a, b) => {
      const aOffline = states[a.id]?.status === 'offline' ? 1 : 0;
      const bOffline = states[b.id]?.status === 'offline' ? 1 : 0;
      if (aOffline !== bOffline) return aOffline - bOffline;
      if (a.priority !== b.priority) return a.priority - b.priority;
      return rank(states[a.id]?.status) - rank(states[b.id]?.status);
    });
}

export interface FailoverCallbacks {
  onServerResult?: (server: DownloadServer, ok: boolean, latencyMs?: number, error?: string) => void;
  onServerSwitch?: (from: DownloadServer, to: DownloadServer, reason: string) => void;
}

/**
 * Executes an async operation across ordered servers with automatic failover.
 * If autoFailover is disabled, only the highest-priority enabled server is attempted.
 */
export async function executeWithServerFailover<T>(
  orderedServers: DownloadServer[],
  autoFailover: boolean,
  runner: (server: DownloadServer) => Promise<T>,
  callbacks?: FailoverCallbacks
): Promise<{ result: T; server: DownloadServer; failedCount: number }> {
  if (orderedServers.length === 0) {
    throw new Error('No enabled servers available.');
  }

  const attempts = autoFailover ? orderedServers : [orderedServers[0]];
  let lastError: Error = new Error('All configured servers failed.');
  let failedCount = 0;

  for (let i = 0; i < attempts.length; i++) {
    const server = attempts[i];
    const start = performance.now();
    try {
      const result = await runner(server);
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      callbacks?.onServerResult?.(server, true, latencyMs);
      return { result, server, failedCount };
    } catch (err: unknown) {
      failedCount++;
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      const reason =
        err instanceof Error
          ? err.name === 'AbortError'
            ? 'Request timed out'
            : err.message
          : 'Server unreachable';

      lastError = err instanceof Error ? err : new Error(reason);
      callbacks?.onServerResult?.(server, false, latencyMs, reason);

      if (i + 1 < attempts.length) {
        callbacks?.onServerSwitch?.(server, attempts[i + 1], reason);
      }
    }
  }

  throw lastError;
}

export interface RemoteDownloadRequest {
  url: string;
  mediaType: MediaType;
  format: AudioFormat;
  quality: AudioBitrate;
  videoResolution: VideoResolution;
}

/**
 * Sends a real download request to a user-configured Cobalt or generic JSON extraction API server.
 * Throws on any network, CORS, timeout, HTTP, or empty-response failure so failover switches servers.
 */
export async function requestRemoteDownload(
  server: DownloadServer,
  payload: RemoteDownloadRequest,
  timeoutMs = 15000
): Promise<Blob> {
  const baseUrl = normalizeServerUrl(server.url);
  if (!baseUrl || baseUrl === LOCAL_ENGINE_URL) {
    throw new Error('Remote download endpoint is not configured.');
  }

  const isVideo = payload.mediaType === 'video' || payload.format === 'mp4';

  const body =
    server.type === 'cobalt'
      ? {
          url: payload.url,
          downloadMode: isVideo ? 'auto' : 'audio',
          audioFormat: isVideo ? 'mp3' : payload.format === 'm4a' ? 'mp3' : payload.format,
          audioBitrate: String(payload.quality),
          videoQuality: payload.videoResolution.replace('p', ''),
        }
      : {
          url: payload.url,
          mediaType: payload.mediaType,
          format: payload.format,
          quality: payload.quality,
          resolution: payload.videoResolution,
        };

  const res = await fetchWithTimeout(
    baseUrl,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, audio/*, video/*, application/octet-stream',
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${server.name}`);
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  // Direct binary stream response
  if (
    contentType.startsWith('audio/') ||
    contentType.startsWith('video/') ||
    contentType.includes('application/octet-stream')
  ) {
    const blob = await res.blob();
    if (blob.size === 0) throw new Error(`${server.name} returned an empty media file.`);
    return blob;
  }

  // JSON response returning a tunnel/redirect/download URL
  const data = await res.json();
  const downloadUrl: string | undefined =
    typeof data?.url === 'string'
      ? data.url
      : typeof data?.downloadUrl === 'string'
      ? data.downloadUrl
      : undefined;

  if (data?.status === 'error') {
    throw new Error(data?.error?.code || `${server.name} rejected the request.`);
  }

  if (!downloadUrl) {
    throw new Error(`${server.name} did not return a downloadable media URL.`);
  }

  const mediaRes = await fetchWithTimeout(downloadUrl, { method: 'GET' }, timeoutMs);
  if (!mediaRes.ok) {
    throw new Error(`Media fetch failed (HTTP ${mediaRes.status}) on ${server.name}`);
  }

  const mediaBlob = await mediaRes.blob();
  if (mediaBlob.size === 0) {
    throw new Error(`${server.name} returned an empty media stream.`);
  }

  return mediaBlob;
}
