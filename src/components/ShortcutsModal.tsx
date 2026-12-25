import React from 'react';
import { X, Command, Keyboard } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface ShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
  t: TranslationDictionary;
}

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({
  isOpen,
  onClose,
  t,
}) => {
  if (!isOpen) return null;

  const isMac = typeof navigator !== 'undefined' && /Mac|iPod|iPhone|iPad/.test(navigator.userAgent);
  const modKey = isMac ? '⌘' : 'Ctrl';

  const shortcutGroups = [
    {
      category: 'Navigation & Views',
      items: [
        { keys: [modKey, 'K'], desc: 'Focus URL Extractor Bar' },
        { keys: [modKey, 'B'], desc: 'Open Batch Importer' },
        { keys: [modKey, 'P'], desc: 'Open Playlists & Albums' },
        { keys: [modKey, 'S'], desc: 'Open Preferences / Settings' },
      ],
    },
    {
      category: 'Queue & Extraction',
      items: [
        { keys: [modKey, 'Enter'], desc: 'Start / Resume All Queued Downloads' },
        { keys: [modKey, 'Shift', 'P'], desc: 'Pause All Active Downloads' },
        { keys: [modKey, 'Shift', 'Z'], desc: 'Export All as ZIP Archive' },
      ],
    },
    {
      category: 'Audio Player & Global',
      items: [
        { keys: ['Space'], desc: 'Play / Pause Current Audio/Video Preview' },
        { keys: ['Esc'], desc: 'Close Active Modal or Drawer' },
        { keys: ['?'], desc: 'Open Keyboard Shortcuts Guide' },
      ],
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="liquid-glass relative w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <Keyboard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">{t.shortcutsTitle}</h2>
              <p className="text-xs text-slate-400">{t.shortcutsDesc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shortcuts list */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[75vh]">
          {shortcutGroups.map((group) => (
            <div key={group.category} className="space-y-2.5">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                {group.category}
              </h3>
              <div className="divide-y divide-slate-800/60 rounded-xl bg-slate-950/70 border border-slate-800/80 overflow-hidden">
                {group.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-4 py-2.5 text-xs text-slate-300"
                  >
                    <span>{item.desc}</span>
                    <div className="flex items-center gap-1">
                      {item.keys.map((k, kIdx) => (
                        <kbd
                          key={kIdx}
                          className="px-2 py-1 bg-slate-900 border border-slate-700/80 rounded-md text-[11px] font-mono text-slate-200 shadow-xs"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/40 flex items-center justify-between text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Command className="w-3.5 h-3.5" />
            <span>Shortcuts are active across the entire app</span>
          </span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg transition-colors cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
