import React, { useState } from 'react';
import { X, Tag, Disc, User, Calendar, Music } from 'lucide-react';
import { DownloadItem, Id3Tags } from '../types';

interface TagEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: DownloadItem | null;
  onSaveTags: (id: string, tags: Id3Tags) => void;
}

export const TagEditorModal: React.FC<TagEditorModalProps> = ({
  isOpen,
  onClose,
  item,
  onSaveTags,
}) => {
  const [tags, setTags] = useState<Id3Tags>({
    title: '',
    artist: '',
    album: '',
    year: '',
    genre: '',
  });

  React.useEffect(() => {
    if (item) {
      setTags({ ...item.id3Tags });
    }
  }, [item]);

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveTags(item.id, tags);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="liquid-glass relative w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Specular hairline top rim */}
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.08]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center justify-center shadow-[0_0_12px_rgba(244,63,94,0.3)]">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Edit ID3 Audio Tags</h2>
              <p className="text-xs text-slate-400">Metadata is embedded inside the exported audio file</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Track preview */}
          <div className="flex items-center gap-3 p-3 bg-slate-950 rounded-xl border border-slate-800">
            <img
              src={item.thumbnailUrl}
              alt={item.title}
              className="w-12 h-12 rounded-lg object-cover border border-slate-800"
              referrerPolicy="no-referrer"
            />
            <div className="min-w-0 flex-1">
              <p className="text-white font-medium truncate">{item.title}</p>
              <p className="text-slate-400 truncate">{item.channel}</p>
            </div>
          </div>

          <div>
            <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1">
              <Music className="w-3.5 h-3.5 text-rose-400" />
              <span>Track Title</span>
            </label>
            <input
              type="text"
              value={tags.title}
              onChange={(e) => setTags({ ...tags, title: e.target.value })}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-white font-sans focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1">
              <User className="w-3.5 h-3.5 text-rose-400" />
              <span>Artist / Channel</span>
            </label>
            <input
              type="text"
              value={tags.artist}
              onChange={(e) => setTags({ ...tags, artist: e.target.value })}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-white font-sans focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                <Disc className="w-3.5 h-3.5 text-rose-400" />
                <span>Album</span>
              </label>
              <input
                type="text"
                value={tags.album}
                onChange={(e) => setTags({ ...tags, album: e.target.value })}
                className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-white font-sans focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="text-slate-400 font-medium flex items-center gap-1.5 mb-1">
                <Calendar className="w-3.5 h-3.5 text-rose-400" />
                <span>Year</span>
              </label>
              <input
                type="text"
                value={tags.year}
                onChange={(e) => setTags({ ...tags, year: e.target.value })}
                className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-white font-sans focus:border-rose-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-slate-400 font-medium block mb-1">Genre</label>
            <input
              type="text"
              value={tags.genre}
              onChange={(e) => setTags({ ...tags, genre: e.target.value })}
              className="w-full py-2 px-3 bg-slate-950 border border-slate-800 rounded-lg text-white font-sans focus:border-rose-500 focus:outline-none"
            />
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 bg-rose-600 hover:bg-rose-500 text-white font-semibold rounded-lg transition-colors cursor-pointer shadow-sm shadow-rose-950"
            >
              Save ID3 Tags
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
