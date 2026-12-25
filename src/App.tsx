import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header';
import { InputHero } from './components/InputHero';
import { QueueToolbar } from './components/QueueToolbar';
import { QueueTable } from './components/QueueTable';
import { PlaylistsView } from './components/PlaylistsView';
import { BatchInputModal } from './components/BatchInputModal';
import { PlaylistModal } from './components/PlaylistModal';
import { SettingsModal } from './components/SettingsModal';
import { ShortcutsModal } from './components/ShortcutsModal';
import { TagEditorModal } from './components/TagEditorModal';
import { AudioPlayerDrawer } from './components/AudioPlayerDrawer';
import { useDownloadQueue } from './hooks/useDownloadQueue';
import { CURATED_COLLECTIONS, resolveUrlInput } from './services/mediaParser';
import {
  AudioBitrate,
  AudioFormat,
  DownloadItem,
  MediaType,
  PlaylistData,
  SupportedLanguage,
  VideoResolution,
} from './types';
import { TRANSLATIONS } from './i18n/translations';
import { CheckCircle2, Keyboard } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'downloader' | 'queue' | 'playlists'>('downloader');

  // Input states
  const [mediaType, setMediaType] = useState<MediaType>('audio');
  const [videoResolution, setVideoResolution] = useState<VideoResolution>('1080p');

  // Modals
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [activePlaylistModal, setActivePlaylistModal] = useState<PlaylistData | null>(null);
  const [tagEditingItem, setTagEditingItem] = useState<DownloadItem | null>(null);
  const [previewingItem, setPreviewingItem] = useState<DownloadItem | null>(null);

  // Notifications
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isResolving, setIsResolving] = useState(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3500);
  }, []);

  // Queue Manager Hook
  const {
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
  } = useDownloadQueue({ onServerFailover: showToast });

  const t = TRANSLATIONS[settings.language] || TRANSLATIONS.en;

  const activeServerName =
    settings.servers.find((s) => s.id === activeServerId && s.enabled)?.name ||
    settings.servers.find((s) => s.enabled)?.name ||
    'Local Browser Engine';

  const handleExportZip = useCallback(async () => {
    const result = await exportAllAsZip();
    if (!result.ok && result.error) {
      showToast(result.error);
    }
  }, [exportAllAsZip, showToast]);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeElement = document.activeElement;
      const isInputFocused =
        activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement;

      const mod = e.metaKey || e.ctrlKey;

      // Cmd/Ctrl + K or "/" (when not typing in an input) -> focus main URL input
      if ((mod && e.key.toLowerCase() === 'k') || (!isInputFocused && e.key === '/')) {
        e.preventDefault();
        const inputEl = document.getElementById('main-url-input');
        if (inputEl) {
          inputEl.focus();
        }
        return;
      }

      // Cmd/Ctrl + B -> Open Batch Modal
      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsBatchModalOpen((prev) => !prev);
        return;
      }

      // Cmd/Ctrl + P -> Switch to Playlists
      if (mod && e.key.toLowerCase() === 'p' && !e.shiftKey) {
        e.preventDefault();
        setActiveTab('playlists');
        return;
      }

      // Cmd/Ctrl + S -> Open Settings / Preferences
      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        setIsSettingsOpen((prev) => !prev);
        return;
      }

      // Cmd/Ctrl + Enter -> Start All Queued
      if (mod && e.key === 'Enter') {
        e.preventDefault();
        startAll();
        showToast('Resumed all queue tasks');
        return;
      }

      // Cmd/Ctrl + Shift + P -> Pause All
      if (mod && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        pauseAll();
        showToast('Paused all queue tasks');
        return;
      }

      // Cmd/Ctrl + Shift + Z -> Export ZIP
      if (mod && e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleExportZip();
        return;
      }

      // ? or Shift + / -> Shortcuts Cheatsheet
      if (!isInputFocused && (e.key === '?' || (e.shiftKey && e.key === '/'))) {
        e.preventDefault();
        setIsShortcutsOpen(true);
        return;
      }

      // Esc -> Close active modal
      if (e.key === 'Escape') {
        setIsBatchModalOpen(false);
        setIsSettingsOpen(false);
        setIsShortcutsOpen(false);
        setActivePlaylistModal(null);
        setTagEditingItem(null);
        setPreviewingItem(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleExportZip, pauseAll, showToast, startAll]);

  // URL extraction handler (supports YouTube, Spotify, SoundCloud, TikTok, Bandcamp, and MP4 video)
  const handleResolveUrl = async (
    url: string,
    targetMediaType: MediaType = mediaType,
    targetResolution: VideoResolution = videoResolution
  ): Promise<boolean> => {
    setIsResolving(true);
    try {
      const formatToUse = targetMediaType === 'video' ? 'mp4' : settings.defaultFormat;
      const res = await resolveUrlInput(
        url,
        settings.defaultQuality,
        formatToUse,
        targetMediaType,
        targetResolution,
        {
          servers: settings.servers,
          serverStates,
          autoFailover: settings.autoFailover,
          callbacks: {
            onServerResult: recordServerResult,
            onServerSwitch: handleServerSwitch,
          },
        }
      );

      if (res.type === 'playlist' && res.playlist) {
        setActivePlaylistModal(res.playlist);
        return true;
      }
      if (res.type === 'track' && res.track) {
        addItem(res.track);
        showToast(`Added "${res.track.title}" to batch queue`);
        setActiveTab('queue');
        return true;
      }
      showToast('Could not resolve link. Please verify URL.');
      return false;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not resolve link. Please verify URL.';
      showToast(msg);
      throw err;
    } finally {
      setIsResolving(false);
    }
  };

  // Batch URLs importer
  const handleAddBatchUrls = async (
    urls: string[],
    quality: AudioBitrate,
    format: AudioFormat
  ) => {
    setIsResolving(true);
    const newItems = [];
    const isVideo = format === 'mp4';
    let skipped = 0;

    for (let i = 0; i < urls.length; i++) {
      const url = urls[i];
      try {
        const res = await resolveUrlInput(
          url,
          quality,
          format,
          isVideo ? 'video' : 'audio',
          videoResolution,
          {
            servers: settings.servers,
            serverStates,
            autoFailover: settings.autoFailover,
            callbacks: {
              onServerResult: recordServerResult,
              onServerSwitch: handleServerSwitch,
            },
          }
        );
        if (res.type === 'track' && res.track) {
          newItems.push({
            ...res.track,
            quality,
            format,
            mediaType: (isVideo ? 'video' : 'audio') as MediaType,
          });
        } else if (res.type === 'playlist' && res.playlist) {
          res.playlist.tracks.forEach((t) => {
            newItems.push({
              ...t,
              quality,
              format,
              mediaType: (isVideo ? 'video' : 'audio') as MediaType,
            });
          });
        } else {
          skipped++;
        }
      } catch {
        skipped++;
      }
    }

    if (newItems.length > 0) {
      addBatchItems(newItems);
      showToast(
        skipped > 0
          ? `Added ${newItems.length} items (${skipped} invalid skipped)`
          : `Added ${newItems.length} items to batch queue`
      );
      setActiveTab('queue');
    } else {
      showToast('No valid media links could be resolved from the batch.');
    }
    setIsResolving(false);
  };

  const handleSelectSamplePlaylist = (playlistId: string) => {
    const pl = CURATED_COLLECTIONS.find((p) => p.id === playlistId);
    if (pl) {
      setActivePlaylistModal(pl);
    }
  };

  const loadDefaultSampleBatch = () => {
    const sampleCollection = CURATED_COLLECTIONS[0];
    if (sampleCollection) {
      addBatchItems(
        sampleCollection.tracks.map((t) => ({
          ...t,
          quality: settings.defaultQuality,
          format: mediaType === 'video' ? 'mp4' : settings.defaultFormat,
          mediaType,
          videoResolution,
        }))
      );
      showToast(`Loaded ${sampleCollection.tracks.length} tracks into queue`);
      setActiveTab('queue');
    }
  };

  const activeWorkerCount = items.filter(
    (i) => i.status === 'downloading' || i.status === 'converting'
  ).length;

  return (
    <div
      dir={settings.language === 'ar' ? 'rtl' : 'ltr'}
      className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-rose-500 selection:text-white pb-24 relative overflow-x-hidden"
    >
      {/* Liquid Glass Background Caustic Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Orb 1: Rose / Pink Caustic */}
        <div className="absolute -top-[15%] left-[20%] w-[550px] h-[550px] rounded-full bg-gradient-to-br from-rose-600/20 via-pink-600/15 to-transparent blur-[120px] animate-liquid-1" />
        {/* Orb 2: Violet / Indigo Depth */}
        <div className="absolute top-[40%] -right-[10%] w-[600px] h-[600px] rounded-full bg-gradient-to-br from-indigo-600/15 via-purple-600/15 to-transparent blur-[140px] animate-liquid-2" />
        {/* Orb 3: Cyan / Teal Accent */}
        <div className="absolute -bottom-[10%] left-[10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-cyan-600/10 via-emerald-600/10 to-transparent blur-[130px] animate-liquid-3" />
        {/* Subtle grid pattern for glass refraction texture */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.015)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.015)_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-70" />
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-20 right-4 z-50 liquid-glass text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2.5 text-xs animate-in slide-in-from-top-2 border border-white/15">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenBatchModal={() => setIsBatchModalOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        queueCount={items.length}
        activeCount={activeWorkerCount}
        currentLanguage={settings.language}
        onChangeLanguage={(lang: SupportedLanguage) => updateLanguage(lang)}
        t={t}
      />

      {/* Main View Area */}
      <main className="relative z-10 flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'downloader' && (
          <div className="space-y-10">
            <InputHero
              onResolveUrl={handleResolveUrl}
              isLoading={isResolving}
              selectedQuality={settings.defaultQuality}
              onChangeQuality={updateGlobalBitrate}
              selectedFormat={settings.defaultFormat}
              onChangeFormat={(f) => setSettings({ ...settings, defaultFormat: f })}
              selectedSpeed={settings.speedLimit}
              onChangeSpeed={updateGlobalSpeedLimit}
              mediaType={mediaType}
              onChangeMediaType={setMediaType}
              videoResolution={videoResolution}
              onChangeVideoResolution={setVideoResolution}
              onOpenBatchModal={() => setIsBatchModalOpen(true)}
              onSelectSamplePlaylist={handleSelectSamplePlaylist}
              activeServerName={activeServerName}
              onOpenServers={() => setIsSettingsOpen(true)}
              t={t}
            />

            {/* If queue has items, render the queue table directly below hero */}
            {items.length > 0 && (
              <section className="pt-6 border-t border-slate-800/80">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-base font-bold text-white">{t.queueTitle}</h3>
                  <button
                    onClick={() => setActiveTab('queue')}
                    className="text-xs text-rose-400 hover:text-rose-300 font-medium cursor-pointer"
                  >
                    View Full Table ({items.length}) →
                  </button>
                </div>
                <QueueToolbar
                  items={items}
                  isQueueActive={isQueueActive}
                  isZipping={isZipping}
                  zipProgress={zipProgress}
                  onStartAll={startAll}
                  onPauseAll={pauseAll}
                  onClearCompleted={clearCompleted}
                  onExportZip={handleExportZip}
                  currentSpeedLimit={settings.speedLimit}
                  onChangeSpeedLimit={updateGlobalSpeedLimit}
                  currentBitrate={settings.defaultQuality}
                  onChangeBitrate={updateGlobalBitrate}
                  t={t}
                />
                <QueueTable
                  items={items}
                  onPlayPreview={(item) => setPreviewingItem(item)}
                  onEditTags={(item) => setTagEditingItem(item)}
                  onPauseItem={pauseItem}
                  onResumeItem={resumeItem}
                  onRemoveItem={removeItem}
                  onChangeQuality={updateItemQuality}
                  onChangeResolution={updateItemResolution}
                  onChangeFormat={updateItemFormat}
                  outputNamingPattern={settings.outputNamingPattern}
                  onLoadSampleBatch={loadDefaultSampleBatch}
                  onOpenBatchModal={() => setIsBatchModalOpen(true)}
                  t={t}
                />
              </section>
            )}
          </div>
        )}

        {activeTab === 'queue' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold text-white tracking-tight">
                {t.queueTitle}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                {t.queueSubtitle}
              </p>
            </div>

            <QueueToolbar
              items={items}
              isQueueActive={isQueueActive}
              isZipping={isZipping}
              zipProgress={zipProgress}
              onStartAll={startAll}
              onPauseAll={pauseAll}
              onClearCompleted={clearCompleted}
              onExportZip={handleExportZip}
              currentSpeedLimit={settings.speedLimit}
              onChangeSpeedLimit={updateGlobalSpeedLimit}
              currentBitrate={settings.defaultQuality}
              onChangeBitrate={updateGlobalBitrate}
              t={t}
            />

            <QueueTable
              items={items}
              onPlayPreview={(item) => setPreviewingItem(item)}
              onEditTags={(item) => setTagEditingItem(item)}
              onPauseItem={pauseItem}
              onResumeItem={resumeItem}
              onRemoveItem={removeItem}
              onChangeQuality={updateItemQuality}
              onChangeResolution={updateItemResolution}
              onChangeFormat={updateItemFormat}
              outputNamingPattern={settings.outputNamingPattern}
              onLoadSampleBatch={loadDefaultSampleBatch}
              onOpenBatchModal={() => setIsBatchModalOpen(true)}
              t={t}
            />
          </div>
        )}

        {activeTab === 'playlists' && (
          <PlaylistsView
            onOpenPlaylistModal={(pl) => setActivePlaylistModal(pl)}
            onResolveUrl={handleResolveUrl}
            isLoading={isResolving}
            t={t}
          />
        )}
      </main>

      {/* Modals */}
      <BatchInputModal
        isOpen={isBatchModalOpen}
        onClose={() => setIsBatchModalOpen(false)}
        onAddBatchUrls={handleAddBatchUrls}
        defaultQuality={settings.defaultQuality}
        defaultFormat={settings.defaultFormat}
        t={t}
      />

      <PlaylistModal
        isOpen={activePlaylistModal !== null}
        onClose={() => setActivePlaylistModal(null)}
        playlist={activePlaylistModal}
        onAddTracksToQueue={(tracks) => {
          addBatchItems(tracks);
          showToast(`Added ${tracks.length} tracks to queue`);
          setActiveTab('queue');
        }}
        defaultQuality={settings.defaultQuality}
        defaultFormat={settings.defaultFormat}
        t={t}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => {
          setSettings(newSettings);
          showToast('Preferences updated');
        }}
        serverStates={serverStates}
        activeServerId={activeServerId}
        isCheckingServers={isCheckingServers}
        onCheckServerHealth={checkServerHealth}
        onAddServer={addServer}
        onRemoveServer={removeServer}
        onToggleServer={toggleServer}
        onMoveServer={moveServer}
        onResetServers={resetServers}
        onToggleAutoFailover={toggleAutoFailover}
        t={t}
      />

      <ShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
        t={t}
      />

      <TagEditorModal
        isOpen={tagEditingItem !== null}
        onClose={() => setTagEditingItem(null)}
        item={tagEditingItem}
        onSaveTags={(id, tags) => {
          updateItemTags(id, tags);
          showToast('Tags updated');
        }}
      />

      {/* Floating Audio & Video Preview Player */}
      <AudioPlayerDrawer
        item={previewingItem}
        onClose={() => setPreviewingItem(null)}
        outputNamingPattern={settings.outputNamingPattern}
      />

      {/* Clean Footer */}
      <footer className="mt-auto border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>{t.brandName} — {t.brandTagline}</p>
          <div className="flex items-center gap-4 text-slate-500 flex-wrap justify-center">
            <span>YouTube · Spotify · SoundCloud · TikTok</span>
            <span aria-hidden="true">·</span>
            <span>MP3 & MP4 1080p</span>
            <span aria-hidden="true">·</span>
            <button
              onClick={() => setIsShortcutsOpen(true)}
              className="hover:text-slate-300 transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>{t.shortcuts} (?)</span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
