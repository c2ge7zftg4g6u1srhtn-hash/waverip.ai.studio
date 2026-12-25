import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX, X, Download, Video } from 'lucide-react';
import { DownloadItem } from '../types';
import {
  formatDuration,
  triggerFileDownload,
  buildFilename,
  getExtensionFromMime,
} from '../utils/audioEngine';

interface AudioPlayerDrawerProps {
  item: DownloadItem | null;
  onClose: () => void;
  outputNamingPattern: string;
}

export const AudioPlayerDrawer: React.FC<AudioPlayerDrawerProps> = ({
  item,
  onClose,
  outputNamingPattern,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const isVideo = item?.mediaType === 'video' || item?.format === 'mp4';
  const activeBlob = item?.videoBlob || item?.audioBlob;
  const activeExt = getExtensionFromMime(activeBlob?.type, isVideo ? 'mp4' : item?.format || 'wav');

  // Load and auto-play when item changes
  useEffect(() => {
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
    setPlaybackError(null);

    if (!item?.downloadUrl) return;

    if (!isVideo) {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.removeAttribute('src');
        videoRef.current.load();
      }

      const audio = audioRef.current || new Audio();
      audioRef.current = audio;
      audio.src = item.downloadUrl;
      audio.volume = volume;
      audio.muted = isMuted;

      const handleLoadedMetadata = () => {
        setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
      };

      const handleTimeUpdate = () => {
        setCurrentTime(audio.currentTime || 0);
      };

      const handleEnded = () => {
        setIsPlaying(false);
        setCurrentTime(0);
      };

      const handleError = () => {
        setIsPlaying(false);
        setPlaybackError('Audio preview could not be decoded in this browser.');
      };

      audio.addEventListener('loadedmetadata', handleLoadedMetadata);
      audio.addEventListener('timeupdate', handleTimeUpdate);
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);

      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {
          setIsPlaying(false);
        });

      return () => {
        audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
        audio.removeEventListener('timeupdate', handleTimeUpdate);
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
        audio.pause();
      };
    }

    // Video mode cleanup & autoplay
    if (audioRef.current) {
      audioRef.current.pause();
    }

    const video = videoRef.current;
    if (!video) return;

    video.src = item.downloadUrl;
    video.volume = volume;
    video.muted = isMuted;

    const handleVideoError = () => {
      setIsPlaying(false);
      setPlaybackError('Video preview could not be decoded in this browser.');
    };

    video.addEventListener('error', handleVideoError);
    video
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => {
        setIsPlaying(false);
      });

    return () => {
      video.removeEventListener('error', handleVideoError);
      video.pause();
    };
  }, [item?.downloadUrl, isVideo]);

  const togglePlay = () => {
    setPlaybackError(null);

    if (isVideo && videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        videoRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setPlaybackError('Video preview could not start playing.');
          });
      }
      return;
    }

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current
          .play()
          .then(() => setIsPlaying(true))
          .catch(() => {
            setIsPlaying(false);
            setPlaybackError('Audio preview could not start playing.');
          });
      }
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (isVideo && videoRef.current) {
      videoRef.current.currentTime = time;
    } else if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const vol = parseFloat(e.target.value);
    setVolume(vol);
    const muted = vol === 0;
    setIsMuted(muted);
    if (videoRef.current) {
      videoRef.current.volume = vol;
      videoRef.current.muted = muted;
    }
    if (audioRef.current) {
      audioRef.current.volume = vol;
      audioRef.current.muted = muted;
    }
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        videoRef.current.volume = 0.5;
        setVolume(0.5);
      }
    }
    if (audioRef.current) {
      audioRef.current.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        audioRef.current.volume = 0.5;
        setVolume(0.5);
      }
    }
  };

  // Waveform canvas animation for audio mode
  useEffect(() => {
    if (isVideo) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.clearRect(0, 0, width, height);

      const numBars = 36;
      const barWidth = 3;
      const spacing = 4;
      const startX = (width - numBars * (barWidth + spacing)) / 2;

      for (let i = 0; i < numBars; i++) {
        const x = startX + i * (barWidth + spacing);
        const wave = isPlaying ? Math.sin(phase + i * 0.45) * 0.5 + 0.5 : 0.15;
        const barHeight = Math.max(3, wave * (height * 0.8));
        const y = (height - barHeight) / 2;

        ctx.fillStyle = isPlaying ? '#f43f5e' : '#475569';
        ctx.fillRect(x, y, barWidth, barHeight);
      }

      if (isPlaying) {
        phase += 0.08;
      }

      animationFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, isVideo]);

  if (!item) return null;

  const handleDownload = () => {
    if (activeBlob) {
      const filename = buildFilename(item.id3Tags, activeExt, outputNamingPattern);
      triggerFileDownload(activeBlob, filename);
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 liquid-glass border-t border-white/[0.1] px-4 sm:px-6 py-3.5 transition-transform animate-in slide-in-from-bottom-4 duration-300">
      {/* Specular hairline top rim */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3.5 min-w-0 w-full sm:w-auto">
          {isVideo ? (
            <div className="relative w-16 h-12 rounded-lg overflow-hidden bg-black shrink-0 border border-slate-700/60 shadow-sm">
              <video
                ref={videoRef}
                src={item.downloadUrl}
                onTimeUpdate={() => setCurrentTime(videoRef.current?.currentTime || 0)}
                onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
                onEnded={() => setIsPlaying(false)}
                className="w-full h-full object-cover"
                playsInline
              />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-800 shrink-0 border border-slate-700/60 shadow-sm">
              <img
                src={item.thumbnailUrl}
                alt={item.title}
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold text-white truncate flex items-center gap-1.5">
              {isVideo && <Video className="w-3 h-3 text-rose-400 shrink-0" />}
              <span className="truncate">{item.title}</span>
            </h4>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
              <span>{item.channel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {isVideo
                  ? `${item.videoResolution || '1080p'} ${activeExt.toUpperCase()}`
                  : `${item.quality} kbps ${activeExt.toUpperCase()}`}
              </span>
            </div>
            {playbackError && (
              <p className="text-[10px] text-rose-400 mt-0.5 truncate">{playbackError}</p>
            )}
          </div>
        </div>

        {/* Center: Waveform canvas or controls */}
        <div className="flex flex-col items-center gap-1.5 w-full max-w-xl">
          <div className="flex items-center gap-4">
            <button
              onClick={togglePlay}
              className="w-9 h-9 rounded-full bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center transition-transform active:scale-90 shadow-md shadow-rose-950 cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>

            {!isVideo && (
              <canvas
                ref={canvasRef}
                width={220}
                height={26}
                className="hidden sm:block opacity-90"
              />
            )}
          </div>

          {/* Time scrubber */}
          <div className="flex items-center gap-2.5 w-full text-[11px] font-mono text-slate-400 tabular-nums">
            <span>{formatDuration(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime}
              onChange={handleSeek}
              className="flex-1 h-1 bg-slate-800 accent-rose-500 rounded-lg cursor-pointer"
            />
            <span>{formatDuration(duration)}</span>
          </div>
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
          <div className="hidden lg:flex items-center gap-2 text-slate-400">
            <button onClick={toggleMute} className="hover:text-white transition-colors cursor-pointer">
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={handleVolume}
              className="w-16 h-1 bg-slate-800 accent-rose-500 rounded-lg cursor-pointer"
            />
          </div>

          <button
            onClick={handleDownload}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-700"
          >
            <Download className="w-3.5 h-3.5 text-rose-400" />
            <span>Save {activeExt.toUpperCase()}</span>
          </button>

          <button
            onClick={() => {
              if (audioRef.current) audioRef.current.pause();
              if (videoRef.current) videoRef.current.pause();
              onClose();
            }}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
