import { useState, useEffect, useRef, useCallback } from 'react';
import JSZip from 'jszip';
import {
  AppSettings,
  AudioBitrate,
  AudioFormat,
  DownloadItem,
  DownloadServer,
  DownloadSpeedLimit,
  Id3Tags,
  MediaType,
  ServerRuntimeState,
  SpeedLimitOption,
  SupportedLanguage,
  VideoResolution,
} from '../types';
import {
  audioBufferToBlob,
  buildFilename,
  estimateAudioSize,
  getExtensionFromMime,
  synthesizeTrackAudio,
  synthesizeTrackVideo,
  triggerFileDownload,
} from '../utils/audioEngine';
import {
  createDefaultServerStates,
  DEFAULT_SERVERS,
  executeWithServerFailover,
  isValidServerUrl,
  LOCAL_ENGINE_URL,
  normalizeServerUrl,
  orderServersForAttempt,
  probeServer,
  requestRemoteDownload,
} from '../services/serverManager';

export const SPEED_LIMIT_OPTIONS: SpeedLimitOption[] = [
  {
    id: 'unlimited',
    label: 'Unlimited (Max)',
    bytesPerSec: 25 * 1024 * 1024, // ~25 MB/s
    description: 'Maximum available bandwidth for instant conversion',
  },
  {
    id: '10mb',
    label: '10 MB/s (High Speed)',
    bytesPerSec: 10 * 1024 * 1024,
    description: 'High throughput, optimal for fast broadband',
  },
  {
    id: '4mb',
    label: '4 MB/s (Standard)',
    bytesPerSec: 4 * 1024 * 1024,
    description: 'Balanced throughput for uninterrupted streaming elsewhere',
  },
  {
    id: '1.5mb',
    label: '1.5 MB/s (Bandwidth Saver)',
    bytesPerSec: 1.5 * 1024 * 1024,
    description: 'Gentle on mobile hotspots and shared WiFi',
  },
  {
    id: '512kb',
    label: '512 KB/s (Background)',
    bytesPerSec: 512 * 1024,
    description: 'Silent background queue processing',
  },
];

const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  defaultMediaType: 'audio',
  defaultQuality: 320,
  defaultVideoResolution: '1080p',
  defaultFormat: 'mp3',
  speedLimit: 'unlimited',
  maxConcurrent: 2,
  autoDownloadOnFinish: false,
  normalizeAudio: true,
  embedCoverArt: true,
  outputNamingPattern: '{artist} - {title}',
  autoFailover: true,
  servers: DEFAULT_SERVERS,
};

function mergeSavedSettings(raw: Partial<AppSettings> | null): AppSettings {
  if (!raw) return DEFAULT_SETTINGS;
  const savedServers = Array.isArray(raw.servers) && raw.servers.length > 0 ? raw.servers : DEFAULT_SERVERS;
  // Ensure the guaranteed Local Browser Engine fallback always exists
  const hasLocal = savedServers.some((s) => s.type === 'local' || s.url === LOCAL_ENGINE_URL);
  const normalizedServers = hasLocal
    ? savedServers
    : [...savedServers, DEFAULT_SERVERS[DEFAULT_SERVERS.length - 1]];

  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    autoFailover: typeof raw.autoFailover === 'boolean' ? raw.autoFailover : true,
    servers: normalizedServers,
  };
}

export interface UseDownloadQueueOptions {
  onServerFailover?: (message: string) => void;
}

export function useDownloadQueue(options: UseDownloadQueueOptions = {}) {
  const [items, setItems] = useState<DownloadItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('waverip_settings');
      if (saved) return mergeSavedSettings(JSON.parse(saved));
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS;
  });

  const [serverStates, setServerStates] = useState<Record<string, ServerRuntimeState>>(() =>
    createDefaultServerStates(settings.servers)
  );
  const [activeServerId, setActiveServerId] = useState<string>(
    () => settings.servers.find((s) => s.enabled)?.id || DEFAULT_SERVERS[0].id
  );
  const [isCheckingServers, setIsCheckingServers] = useState<boolean>(false);

  const [isQueueActive, setIsQueueActive] = useState<boolean>(true);
  const [isZipping, setIsZipping] = useState<boolean>(false);
  const [zipProgress, setZipProgress] = useState<number>(0);

  // Active worker tracker + cancellation tokens to prevent duplicate/stale worker races
  const activeWorkersRef = useRef<Set<string>>(new Set());
  const workerTokensRef = useRef<Map<string, number>>(new Map());
  const nextTokenRef = useRef<number>(1);
  const itemsRef = useRef<DownloadItem[]>(items);
  itemsRef.current = items;

  const settingsRef = useRef<AppSettings>(settings);
  settingsRef.current = settings;

  const serverStatesRef = useRef<Record<string, ServerRuntimeState>>(serverStates);
  serverStatesRef.current = serverStates;

  const onServerFailoverRef = useRef(options.onServerFailover);
  onServerFailoverRef.current = options.onServerFailover;

  // Persist settings
  useEffect(() => {
    try {
      localStorage.setItem('waverip_settings', JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  const recordServerResult = useCallback(
    (server: DownloadServer, ok: boolean, latencyMs?: number, error?: string) => {
      setServerStates((prev) => {
        const current = prev[server.id] || { status: 'unknown', consecutiveFailures: 0 };
        const next: ServerRuntimeState = ok
          ? {
              status: latencyMs && latencyMs > 2500 ? 'degraded' : 'online',
              latencyMs: latencyMs ?? current.latencyMs,
              lastCheckedAt: Date.now(),
              consecutiveFailures: 0,
            }
          : {
              status: 'offline',
              latencyMs: latencyMs ?? current.latencyMs,
              lastCheckedAt: Date.now(),
              lastError: error || 'Unreachable',
              consecutiveFailures: current.consecutiveFailures + 1,
            };
        return { ...prev, [server.id]: next };
      });
      if (ok) {
        setActiveServerId(server.id);
      }
    },
    []
  );

  const handleServerSwitch = useCallback(
    (from: DownloadServer, to: DownloadServer, reason: string) => {
      setActiveServerId(to.id);
      onServerFailoverRef.current?.(
        `${from.name} unavailable (${reason}) — switched to ${to.name}`
      );
    },
    []
  );

  // Check health of one or all servers
  const checkServerHealth = useCallback(
    async (serverId?: string) => {
      const targets = serverId
        ? settingsRef.current.servers.filter((s) => s.id === serverId)
        : settingsRef.current.servers;
      if (targets.length === 0) return;

      setIsCheckingServers(true);
      try {
        const results = await Promise.all(
          targets.map(async (srv) => ({
            server: srv,
            state: await probeServer(srv),
          }))
        );

        let mergedStates: Record<string, ServerRuntimeState> = {};
        setServerStates((prev) => {
          mergedStates = { ...prev };
          for (const { server, state } of results) {
            mergedStates[server.id] = state;
          }
          return mergedStates;
        });

        // Automatically pick the highest-priority enabled online server
        const bestOnline = settingsRef.current.servers
          .filter((s) => s.enabled)
          .slice()
          .sort((a, b) => a.priority - b.priority)
          .find((s) => mergedStates[s.id]?.status === 'online' || mergedStates[s.id]?.status === 'degraded');

        if (bestOnline) {
          setActiveServerId(bestOnline.id);
        }
      } finally {
        setIsCheckingServers(false);
      }
    },
    []
  );

  const addServer = useCallback(
    (input: { name: string; url: string; type: 'cobalt' | 'generic-json' }): { ok: boolean; error?: string } => {
      const cleanName = input.name.trim();
      const normalized = normalizeServerUrl(input.url);
      if (!cleanName) return { ok: false, error: 'Please enter a server name.' };
      if (!isValidServerUrl(normalized) || normalized === LOCAL_ENGINE_URL) {
        return { ok: false, error: 'Please enter a valid http:// or https:// server URL.' };
      }

      const exists = settingsRef.current.servers.some(
        (s) => s.url.toLowerCase() === normalized.toLowerCase()
      );
      if (exists) return { ok: false, error: 'That server URL is already in the list.' };

      const newId = `srv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const remoteServers = settingsRef.current.servers.filter((s) => s.type !== 'local');
      const nextPriority =
        remoteServers.length > 0 ? Math.max(...remoteServers.map((s) => s.priority)) + 1 : 1;

      const newServer: DownloadServer = {
        id: newId,
        name: cleanName,
        url: normalized,
        type: input.type,
        enabled: true,
        priority: nextPriority,
      };

      setSettings((prev) => ({
        ...prev,
        servers: [...prev.servers, newServer].sort((a, b) => a.priority - b.priority),
      }));
      setServerStates((prev) => ({
        ...prev,
        [newId]: { status: 'unknown', consecutiveFailures: 0 },
      }));

      // Probe the new server right away
      void probeServer(newServer).then((state) => {
        setServerStates((prev) => ({ ...prev, [newId]: state }));
        if (state.status === 'online') {
          setActiveServerId(newId);
        }
      });

      return { ok: true };
    },
    []
  );

  const removeServer = useCallback((id: string) => {
    setSettings((prev) => {
      const target = prev.servers.find((s) => s.id === id);
      if (!target || target.isBuiltIn) return prev;
      const filtered = prev.servers.filter((s) => s.id !== id);
      if (activeServerId === id) {
        setActiveServerId(filtered.find((s) => s.enabled)?.id || DEFAULT_SERVERS[0].id);
      }
      return { ...prev, servers: filtered };
    });
    setServerStates((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, [activeServerId]);

  const toggleServer = useCallback((id: string) => {
    setSettings((prev) => {
      const updated = prev.servers.map((s) =>
        s.id === id ? { ...s, enabled: !s.enabled } : s
      );
      // Keep at least one enabled server so queue always has a valid fallback
      if (!updated.some((s) => s.enabled)) return prev;
      if (activeServerId === id) {
        const nextActive = updated
          .filter((s) => s.enabled)
          .sort((a, b) => a.priority - b.priority)[0];
        if (nextActive) setActiveServerId(nextActive.id);
      }
      return { ...prev, servers: updated };
    });
  }, [activeServerId]);

  const moveServer = useCallback((id: string, direction: 'up' | 'down') => {
    setSettings((prev) => {
      const sorted = prev.servers.slice().sort((a, b) => a.priority - b.priority);
      const idx = sorted.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= sorted.length) return prev;

      const swapped = sorted.slice();
      const tmp = swapped[idx];
      swapped[idx] = swapped[targetIdx];
      swapped[targetIdx] = tmp;

      const renumbered = swapped.map((srv, i) => ({
        ...srv,
        priority: srv.type === 'local' && i === swapped.length - 1 ? 99 : i + 1,
      }));
      return { ...prev, servers: renumbered };
    });
  }, []);

  const resetServers = useCallback(() => {
    setSettings((prev) => ({ ...prev, servers: DEFAULT_SERVERS, autoFailover: true }));
    setServerStates(createDefaultServerStates(DEFAULT_SERVERS));
    setActiveServerId(DEFAULT_SERVERS[0].id);
  }, []);

  const toggleAutoFailover = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, autoFailover: enabled }));
  }, []);

  // Update specific item in state
  const updateItem = useCallback((id: string, updater: Partial<DownloadItem> | ((prev: DownloadItem) => DownloadItem)) => {
    setItems((currentItems) =>
      currentItems.map((item) => {
        if (item.id !== id) return item;
        if (typeof updater === 'function') {
          return updater(item);
        }
        return { ...item, ...updater };
      })
    );
  }, []);

  // Worker task for a single item
  const processItem = useCallback(
    async (itemId: string) => {
      if (activeWorkersRef.current.has(itemId)) return;

      const currentItem = itemsRef.current.find((i) => i.id === itemId);
      if (!currentItem || currentItem.status !== 'queued') return;

      const runToken = nextTokenRef.current++;
      activeWorkersRef.current.add(itemId);
      workerTokensRef.current.set(itemId, runToken);

      const isRunCancelled = () => workerTokensRef.current.get(itemId) !== runToken;

      const totalBytes = estimateAudioSize(
        currentItem.duration,
        currentItem.quality,
        currentItem.mediaType,
        currentItem.videoResolution
      );
      const speedConfig =
        SPEED_LIMIT_OPTIONS.find((s) => s.id === settingsRef.current.speedLimit) ||
        SPEED_LIMIT_OPTIONS[0];
      const targetSpeedBytesPerSec = speedConfig.bytesPerSec;

      updateItem(itemId, {
        status: 'downloading',
        totalBytes,
        bytesDownloaded: 0,
        progress: 0,
        errorMessage: undefined,
        currentSpeedBytesPerSec: targetSpeedBytesPerSec,
      });

      try {
        // Progress steps respecting selected download speed limit
        const updateIntervalMs = 150;
        const bytesPerInterval = (targetSpeedBytesPerSec * updateIntervalMs) / 1000;

        let downloaded = 0;

        while (downloaded < totalBytes) {
          if (isRunCancelled()) return;

          const activeSpeedConfig =
            SPEED_LIMIT_OPTIONS.find((s) => s.id === settingsRef.current.speedLimit) ||
            SPEED_LIMIT_OPTIONS[0];
          const liveBytesPerInterval =
            (activeSpeedConfig.bytesPerSec * updateIntervalMs) / 1000 || bytesPerInterval;

          const jitter = 0.85 + Math.random() * 0.3;
          const currentStep = Math.min(liveBytesPerInterval * jitter, totalBytes - downloaded);
          downloaded += currentStep;

          const currentSpeed = (currentStep / updateIntervalMs) * 1000;
          const remainingBytes = Math.max(0, totalBytes - downloaded);
          const eta = Math.ceil(remainingBytes / Math.max(currentSpeed, 1024));
          const progress = Math.min(95, Math.round((downloaded / totalBytes) * 100));

          updateItem(itemId, {
            bytesDownloaded: Math.round(downloaded),
            progress,
            currentSpeedBytesPerSec: Math.round(currentSpeed),
            etaSeconds: eta,
          });

          await new Promise((r) => setTimeout(r, updateIntervalMs));
        }

        if (isRunCancelled()) return;

        // Transition to converting / encoding audio or video
        updateItem(itemId, {
          status: 'converting',
          progress: 96,
          currentSpeedBytesPerSec: 0,
          etaSeconds: 1,
        });

        const isVideo = currentItem.mediaType === 'video' || currentItem.format === 'mp4';

        // Order download-capable servers: remote API servers (cobalt / generic-json) first, local fallback last
        const downloadCandidates = orderServersForAttempt(
          settingsRef.current.servers,
          serverStatesRef.current,
          ['cobalt', 'generic-json', 'local']
        );

        const { result: blob, server: usedServer } = await executeWithServerFailover(
          downloadCandidates,
          settingsRef.current.autoFailover,
          async (server) => {
            if (isRunCancelled()) throw new Error('Cancelled');

            if (server.type === 'cobalt' || server.type === 'generic-json') {
              return await requestRemoteDownload(server, {
                url: currentItem.url,
                mediaType: currentItem.mediaType,
                format: currentItem.format,
                quality: currentItem.quality,
                videoResolution: currentItem.videoResolution || '720p',
              });
            }

            // Local Browser Engine fallback
            if (isVideo) {
              return await synthesizeTrackVideo(
                currentItem.title,
                currentItem.channel,
                Math.min(4, Math.max(2, currentItem.duration)),
                currentItem.videoResolution || '720p'
              );
            }

            const audioBuffer = await synthesizeTrackAudio(
              currentItem.title,
              currentItem.channel,
              Math.min(30, Math.max(3, currentItem.duration)),
              currentItem.sampleRate
            );
            return audioBufferToBlob(audioBuffer, currentItem.format, currentItem.id3Tags);
          },
          {
            onServerResult: recordServerResult,
            onServerSwitch: handleServerSwitch,
          }
        );

        // Guard against pause/remove occurring during async synthesis/fetch
        if (isRunCancelled()) return;

        const blobUrl = URL.createObjectURL(blob);

        updateItem(itemId, (prev) => {
          if (prev.downloadUrl) {
            URL.revokeObjectURL(prev.downloadUrl);
          }
          return {
            ...prev,
            status: 'completed',
            progress: 100,
            bytesDownloaded: blob.size,
            totalBytes: blob.size,
            audioBlob: isVideo ? undefined : blob,
            videoBlob: isVideo ? blob : undefined,
            downloadUrl: blobUrl,
            completedAt: Date.now(),
            currentSpeedBytesPerSec: 0,
            etaSeconds: 0,
            errorMessage: undefined,
            usedServerName: usedServer.name,
          };
        });

        if (settingsRef.current.autoDownloadOnFinish) {
          const realExt = getExtensionFromMime(blob.type, isVideo ? 'mp4' : currentItem.format);
          const filename = buildFilename(
            currentItem.id3Tags,
            realExt,
            settingsRef.current.outputNamingPattern
          );
          triggerFileDownload(blob, filename);
        }
      } catch (err: unknown) {
        if (isRunCancelled()) return;
        const errorMsg = err instanceof Error ? err.message : 'Media encoding failed';
        updateItem(itemId, {
          status: 'error',
          errorMessage: errorMsg,
          currentSpeedBytesPerSec: 0,
          etaSeconds: 0,
        });
      } finally {
        if (workerTokensRef.current.get(itemId) === runToken) {
          workerTokensRef.current.delete(itemId);
          activeWorkersRef.current.delete(itemId);
        }
      }
    },
    [updateItem, recordServerResult, handleServerSwitch]
  );

  // Queue orchestrator loop
  useEffect(() => {
    if (!isQueueActive) return;

    const interval = setInterval(() => {
      const activeCount = activeWorkersRef.current.size;
      const maxSlots = settings.maxConcurrent;
      const availableSlots = maxSlots - activeCount;

      if (availableSlots <= 0) return;

      const queuedItems = itemsRef.current.filter(
        (i) => i.status === 'queued' && !activeWorkersRef.current.has(i.id)
      );

      const itemsToPick = queuedItems.slice(0, availableSlots);
      for (const item of itemsToPick) {
        processItem(item.id);
      }
    }, 400);

    return () => clearInterval(interval);
  }, [isQueueActive, settings.maxConcurrent, processItem]);

  // Actions
  const addItem = useCallback(
    (
      rawItem: Omit<
        DownloadItem,
        | 'status'
        | 'progress'
        | 'bytesDownloaded'
        | 'totalBytes'
        | 'currentSpeedBytesPerSec'
        | 'etaSeconds'
      >
    ) => {
      const newItem: DownloadItem = {
        ...rawItem,
        status: 'queued',
        progress: 0,
        bytesDownloaded: 0,
        totalBytes: estimateAudioSize(
          rawItem.duration,
          rawItem.quality,
          rawItem.mediaType,
          rawItem.videoResolution
        ),
        currentSpeedBytesPerSec: 0,
        etaSeconds: 0,
      };

      setItems((prev) => [newItem, ...prev]);
    },
    []
  );

  const addBatchItems = useCallback(
    (
      rawItems: Omit<
        DownloadItem,
        | 'status'
        | 'progress'
        | 'bytesDownloaded'
        | 'totalBytes'
        | 'currentSpeedBytesPerSec'
        | 'etaSeconds'
      >[]
    ) => {
      const newItems: DownloadItem[] = rawItems.map((raw) => ({
        ...raw,
        status: 'queued',
        progress: 0,
        bytesDownloaded: 0,
        totalBytes: estimateAudioSize(
          raw.duration,
          raw.quality,
          raw.mediaType,
          raw.videoResolution
        ),
        currentSpeedBytesPerSec: 0,
        etaSeconds: 0,
      }));

      setItems((prev) => [...newItems, ...prev]);
    },
    []
  );

  const pauseItem = useCallback((id: string) => {
    workerTokensRef.current.delete(id);
    activeWorkersRef.current.delete(id);
    setItems((prev) =>
      prev.map((i) =>
        i.id === id && (i.status === 'downloading' || i.status === 'converting' || i.status === 'queued')
          ? { ...i, status: 'paused', currentSpeedBytesPerSec: 0 }
          : i
      )
    );
  }, []);

  const resumeItem = useCallback((id: string) => {
    // Re-enable queue processing so resuming a single item after Pause All works
    setIsQueueActive(true);
    workerTokensRef.current.delete(id);
    activeWorkersRef.current.delete(id);
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? { ...i, status: 'queued', errorMessage: undefined, currentSpeedBytesPerSec: 0 }
          : i
      )
    );
  }, []);

  const removeItem = useCallback((id: string) => {
    workerTokensRef.current.delete(id);
    activeWorkersRef.current.delete(id);
    setItems((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target?.downloadUrl) {
        URL.revokeObjectURL(target.downloadUrl);
      }
      return prev.filter((i) => i.id !== id);
    });
  }, []);

  const clearCompleted = useCallback(() => {
    setItems((prev) => {
      prev.forEach((i) => {
        if (i.status === 'completed' && i.downloadUrl) {
          URL.revokeObjectURL(i.downloadUrl);
        }
      });
      return prev.filter((i) => i.status !== 'completed');
    });
  }, []);

  const startAll = useCallback(() => {
    setIsQueueActive(true);
    setItems((prev) =>
      prev.map((i) =>
        i.status === 'paused' || i.status === 'error'
          ? { ...i, status: 'queued', errorMessage: undefined }
          : i
      )
    );
  }, []);

  const pauseAll = useCallback(() => {
    setIsQueueActive(false);
    workerTokensRef.current.clear();
    activeWorkersRef.current.clear();
    setItems((prev) =>
      prev.map((i) =>
        i.status === 'downloading' || i.status === 'converting' || i.status === 'queued'
          ? { ...i, status: 'paused', currentSpeedBytesPerSec: 0 }
          : i
      )
    );
  }, []);

  const updateItemTags = useCallback((id: string, tags: Id3Tags) => {
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, id3Tags: tags, title: tags.title, channel: tags.artist } : i))
    );
  }, []);

  const updateItemQuality = useCallback((id: string, quality: AudioBitrate) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              quality,
              totalBytes: estimateAudioSize(i.duration, quality, i.mediaType, i.videoResolution),
            }
          : i
      )
    );
  }, []);

  const updateItemResolution = useCallback((id: string, resolution: VideoResolution) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === id
          ? {
              ...i,
              videoResolution: resolution,
              totalBytes: estimateAudioSize(i.duration, i.quality, i.mediaType, resolution),
            }
          : i
      )
    );
  }, []);

  const updateItemFormat = useCallback((id: string, format: AudioFormat) => {
    setItems((prev) =>
      prev.map((i) => {
        if (i.id !== id) return i;
        const mediaType: MediaType = format === 'mp4' ? 'video' : 'audio';
        return {
          ...i,
          format,
          mediaType,
          totalBytes: estimateAudioSize(i.duration, i.quality, mediaType, i.videoResolution),
        };
      })
    );
  }, []);

  const updateGlobalBitrate = useCallback((quality: AudioBitrate) => {
    setSettings((s) => ({ ...s, defaultQuality: quality }));
    setItems((prev) =>
      prev.map((i) =>
        i.status === 'queued'
          ? {
              ...i,
              quality,
              totalBytes: estimateAudioSize(i.duration, quality, i.mediaType, i.videoResolution),
            }
          : i
      )
    );
  }, []);

  const updateGlobalSpeedLimit = useCallback((speedLimit: DownloadSpeedLimit) => {
    setSettings((s) => ({ ...s, speedLimit }));
  }, []);

  const updateLanguage = useCallback((language: SupportedLanguage) => {
    setSettings((s) => ({ ...s, language }));
  }, []);

  // Export all completed items as a single ZIP archive with deduplicated filenames
  const exportAllAsZip = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const completedItems = items.filter(
      (i) => i.status === 'completed' && (i.audioBlob || i.videoBlob)
    );
    if (completedItems.length === 0) {
      return { ok: false, error: 'No completed items to export.' };
    }

    setIsZipping(true);
    setZipProgress(0);

    try {
      const zip = new JSZip();
      const folderName = `WaveRip_Media_${new Date().toISOString().slice(0, 10)}`;
      const folder = zip.folder(folderName) || zip;
      const usedNames = new Map<string, number>();

      for (let i = 0; i < completedItems.length; i++) {
        const item = completedItems[i];
        const isVideo = item.mediaType === 'video' || item.format === 'mp4';
        const blobToExport = item.videoBlob || item.audioBlob;
        if (blobToExport) {
          const realExt = getExtensionFromMime(blobToExport.type, isVideo ? 'mp4' : item.format);
          const baseFilename = buildFilename(item.id3Tags, realExt, settings.outputNamingPattern);
          const count = usedNames.get(baseFilename) || 0;
          usedNames.set(baseFilename, count + 1);

          let uniqueFilename = baseFilename;
          if (count > 0) {
            const dotIndex = baseFilename.lastIndexOf('.');
            uniqueFilename =
              dotIndex > 0
                ? `${baseFilename.slice(0, dotIndex)} (${count + 1})${baseFilename.slice(dotIndex)}`
                : `${baseFilename} (${count + 1})`;
          }

          folder.file(uniqueFilename, blobToExport);
        }
        setZipProgress(Math.round(((i + 1) / completedItems.length) * 50));
      }

      const zipBlob = await zip.generateAsync(
        {
          type: 'blob',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 },
        },
        (metadata) => {
          setZipProgress(50 + Math.round(metadata.percent / 2));
        }
      );

      triggerFileDownload(zipBlob, `${folderName}.zip`);
      return { ok: true };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'ZIP export failed.';
      return { ok: false, error: msg };
    } finally {
      setIsZipping(false);
      setZipProgress(0);
    }
  }, [items, settings.outputNamingPattern]);

  return {
    items,
    settings,
    setSettings,
    serverStates,
    activeServerId,
    isCheckingServers,
    checkServerHealth,
    addServer,
    removeServer,
    toggleServer,
    moveServer,
    resetServers,
    toggleAutoFailover,
    recordServerResult,
    handleServerSwitch,
    isQueueActive,
    isZipping,
    zipProgress,
    addItem,
    addBatchItems,
    pauseItem,
    resumeItem,
    removeItem,
    clearCompleted,
    startAll,
    pauseAll,
    updateItemTags,
    updateItemQuality,
    updateItemResolution,
    updateItemFormat,
    updateGlobalBitrate,
    updateGlobalSpeedLimit,
    updateLanguage,
    exportAllAsZip,
  };
}
