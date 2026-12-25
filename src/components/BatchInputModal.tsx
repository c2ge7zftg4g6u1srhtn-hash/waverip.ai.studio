import React, { useState } from 'react';
import { X, Layers, AlertCircle, PlusCircle, Sparkles } from 'lucide-react';
import { AudioBitrate, AudioFormat } from '../types';
import { parseBatchUrls } from '../services/mediaParser';
import { TranslationDictionary } from '../i18n/translations';

interface BatchInputModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddBatchUrls: (urls: string[], quality: AudioBitrate, format: AudioFormat) => Promise<void>;
  defaultQuality: AudioBitrate;
  defaultFormat: AudioFormat;
  t: TranslationDictionary;
}

export const BatchInputModal: React.FC<BatchInputModalProps> = ({
  isOpen,
  onClose,
  onAddBatchUrls,
  defaultQuality,
  defaultFormat,
  t,
}) => {
  const [text, setText] = useState('');
  const [quality, setQuality] = useState<AudioBitrate>(defaultQuality);
  const [format, setFormat] = useState<AudioFormat>(defaultFormat);
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setQuality(defaultQuality);
      setFormat(defaultFormat);
    }
  }, [isOpen, defaultQuality, defaultFormat]);

  if (!isOpen) return null;

  const detectedUrls = parseBatchUrls(text);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (detectedUrls.length === 0) return;

    setIsSubmitting(true);
    try {
      await onAddBatchUrls(detectedUrls, quality, format);
      setText('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadExampleBatch = () => {
    setText(
      `https://www.youtube.com/watch?v=5qap5aO4i9A\nhttps://open.spotify.com/track/7qiZfU4dY1lWllzX7mPBI3\nhttps://soundcloud.com/chill-underground/deep-sub-resonance\nhttps://www.youtube.com/watch?v=ER97mPHhgtM\nhttps://open.spotify.com/track/0VjIjW4GlUZAMYd2vXMi3b`
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="liquid-glass relative w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t.batchModalTitle}</h2>
              <p className="text-xs text-slate-400">{t.batchModalDesc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <form onSubmit={handleSubmit} className="p-6 flex-1 overflow-y-auto space-y-4">
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-slate-300">
                Media URLs (YouTube, Spotify, SoundCloud, TikTok)
              </label>
              <button
                type="button"
                onClick={loadExampleBatch}
                className="text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1 cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{t.fillSampleBatch}</span>
              </button>
            </div>
            <textarea
              rows={8}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`https://www.youtube.com/watch?v=...\nhttps://open.spotify.com/track/...\nhttps://soundcloud.com/...`}
              className="w-full p-3.5 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-600 focus:outline-none focus:border-rose-500 font-mono text-xs leading-relaxed"
            />
          </div>

          {/* Real-time URL count indicator */}
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <div className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
              <span>
                {t.detectedValidLinks}{' '}
                <strong className="text-rose-400 font-mono tabular-nums">
                  {detectedUrls.length}
                </strong>
              </span>
            </div>
            <span>Bitrate & format applied to whole batch</span>
          </div>

          {/* Quality & Format options */}
          <div className="grid grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Batch Audio Quality
              </label>
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                {([320, 256, 192, 128] as AudioBitrate[]).map((br) => (
                  <button
                    key={br}
                    type="button"
                    onClick={() => setQuality(br)}
                    className={`flex-1 py-1.5 px-2 text-center font-mono text-xs tabular-nums rounded-md transition-colors cursor-pointer ${
                      quality === br
                        ? 'bg-rose-600 text-white font-medium'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    {br}k
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Batch Format Container
              </label>
              <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                {(['mp3', 'mp4', 'm4a', 'flac'] as AudioFormat[]).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`flex-1 py-1.5 px-1.5 text-center font-mono uppercase text-xs rounded-md transition-colors cursor-pointer ${
                      format === fmt
                        ? 'bg-slate-800 text-white font-medium border border-slate-700'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={detectedUrls.length === 0 || isSubmitting}
              className="px-5 py-2.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:pointer-events-none text-white text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors cursor-pointer shadow-sm shadow-rose-950 active:scale-98"
            >
              <PlusCircle className="w-4 h-4" />
              <span>
                {isSubmitting
                  ? t.resolving
                  : `${t.addTracksToQueue} (${detectedUrls.length})`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
