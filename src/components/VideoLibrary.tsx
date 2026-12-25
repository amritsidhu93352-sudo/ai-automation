import React, { useMemo, useState } from 'react';
import {
  Search,
  CheckSquare,
  Square,
  Sparkles,
  CheckCircle2,
  Trash2,
  Download,
  CalendarPlus,
  Film,
  SlidersHorizontal,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { VideoStatus } from '../types';
import { exportVideosToCsv, formatBytes, formatDuration } from '../utils/videoUtils';

const CATEGORIES: Array<{ id: 'all' | VideoStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unanalysed', label: 'Unanalysed' },
  { id: 'analysing', label: 'Analysing' },
  { id: 'ready_for_review', label: 'Ready for Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'published', label: 'Published' },
  { id: 'failed', label: 'Failed' },
];

export const VideoLibrary: React.FC = () => {
  const {
    videos,
    openVideoEditor,
    updateVideoStatus,
    deleteVideos,
    analyzeVideo,
    setRoute,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | VideoStatus>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'duration' | 'size'>('newest');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos
      .filter((v) => (statusFilter === 'all' ? true : v.status === statusFilter))
      .filter((v) => {
        if (!q) return true;
        return (
          v.fileName.toLowerCase().includes(q) ||
          v.analysis?.topic?.toLowerCase().includes(q) ||
          v.analysis?.category?.toLowerCase().includes(q) ||
          v.captions?.selectedTitle?.toLowerCase().includes(q) ||
          v.analysis?.keywords?.some((k) => k.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        if (sortBy === 'duration') return b.durationSec - a.durationSec;
        return b.fileSize - a.fileSize;
      });
  }, [videos, statusFilter, search, sortBy]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((v) => v.id));
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => {
          const count =
            cat.id === 'all' ? videos.length : videos.filter((v) => v.status === cat.id).length;
          const active = statusFilter === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setStatusFilter(cat.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                active
                  ? 'bg-violet-600 text-white shadow-lg shadow-violet-900/30'
                  : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {cat.label} <span className="ml-1 opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Search, Sort & Export Toolbar */}
      <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by filename, AI topic, category, or keyword..."
            className="input-dark pl-10"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0d16] px-3 py-2 text-xs text-slate-300">
            <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-transparent outline-none"
            >
              <option value="newest" className="bg-[#0b0d16]">Newest First</option>
              <option value="oldest" className="bg-[#0b0d16]">Oldest First</option>
              <option value="duration" className="bg-[#0b0d16]">Longest Duration</option>
              <option value="size" className="bg-[#0b0d16]">Largest Size</option>
            </select>
          </div>
          <button
            onClick={() => exportVideosToCsv(filtered)}
            disabled={filtered.length === 0}
            className="btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 px-4 py-3">
          <span className="text-xs font-semibold text-violet-200">
            {selectedIds.length} video(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                selectedIds.forEach((id) => void analyzeVideo(id));
              }}
              className="btn-secondary py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-400" /> Bulk Analyse
            </button>
            <button
              onClick={() => {
                updateVideoStatus(selectedIds, 'approved');
                setSelectedIds([]);
              }}
              className="btn-primary py-1.5 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Bulk Approve
            </button>
            <button
              onClick={() => setRoute('scheduler')}
              className="btn-secondary py-1.5 text-xs"
            >
              <CalendarPlus className="h-3.5 w-3.5" /> Schedule
            </button>
            <button
              onClick={() => {
                deleteVideos(selectedIds);
                setSelectedIds([]);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" /> Bulk Delete
            </button>
          </div>
        </div>
      )}

      {/* Video Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-2xl py-16 text-center">
          <Film className="h-10 w-10 text-slate-600" />
          <p className="mt-3 text-sm text-slate-400">No videos match the current filter.</p>
          <button onClick={() => setRoute('upload')} className="btn-primary mt-4 text-xs">
            Upload Videos
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-slate-400">
            <button onClick={toggleSelectAll} className="inline-flex items-center gap-1.5 hover:text-white">
              {selectedIds.length === filtered.length ? (
                <CheckSquare className="h-4 w-4 text-violet-400" />
              ) : (
                <Square className="h-4 w-4" />
              )}
              Select All ({filtered.length})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((v) => {
              const isSelected = selectedIds.includes(v.id);
              return (
                <div
                  key={v.id}
                  className={`glass-card group overflow-hidden rounded-2xl transition ${
                    isSelected ? 'ring-2 ring-violet-500' : 'hover:border-slate-700'
                  }`}
                >
                  <div className="relative aspect-[9/12] max-h-56 w-full bg-[#0b0d16]">
                    {v.thumbnailUrl ? (
                      <img
                        src={v.thumbnailUrl}
                        alt={v.fileName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Film className="h-8 w-8 text-slate-600" />
                      </div>
                    )}
                    <button
                      onClick={() => toggleSelect(v.id)}
                      className="absolute left-3 top-3 rounded-lg bg-black/60 p-1.5 text-white backdrop-blur-sm"
                    >
                      {isSelected ? (
                        <CheckSquare className="h-4 w-4 text-violet-400" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </button>
                    <span className="absolute bottom-2.5 right-2.5 rounded-md bg-black/75 px-2 py-0.5 text-[11px] font-mono text-white">
                      {formatDuration(v.durationSec)}
                    </span>
                    <span className="absolute right-3 top-3 rounded-full bg-black/75 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-violet-300 backdrop-blur-sm">
                      {v.status.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="truncate text-sm font-semibold text-white">
                      {v.captions?.selectedTitle || v.fileName}
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                      <span>{v.analysis?.category || 'Uncategorized'}</span>
                      <span>{formatBytes(v.fileSize)}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2">
                      <button
                        onClick={() => openVideoEditor(v.id)}
                        className="btn-primary flex-1 py-1.5 text-xs"
                      >
                        Review & Edit
                      </button>
                      {v.status === 'ready_for_review' && (
                        <button
                          onClick={() => updateVideoStatus([v.id], 'approved')}
                          className="btn-secondary py-1.5 text-xs"
                          title="Approve Video"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
