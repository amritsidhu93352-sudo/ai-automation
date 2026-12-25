import React, { useMemo, useRef, useState } from 'react';
import {
  UploadCloud,
  Search,
  CheckSquare,
  Square,
  CheckCircle2,
  Trash2,
  Sparkles,
  Film,
  Link2,
  Download,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { VideoStatus } from '../types';
import { exportVideosToCsv, formatBytes, formatDuration } from '../utils/videoUtils';

const FILTERS: Array<{ id: 'all' | VideoStatus; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'unanalysed', label: 'New' },
  { id: 'ready_for_review', label: 'Ready for Review' },
  { id: 'approved', label: 'Approved' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'published', label: 'Published' },
];

export const VideosWorkspace: React.FC = () => {
  const {
    videos,
    uploadVideos,
    importAuthorizedVideo,
    deleteVideos,
    updateVideoStatus,
    analyzeVideo,
    openVideoEditor,
    setRoute,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const [showUrlImport, setShowUrlImport] = useState(false);
  const [importUrl, setImportUrl] = useState('');

  const [statusFilter, setStatusFilter] = useState<'all' | VideoStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setUploadMsg(null);
    const res = await uploadVideos(Array.from(fileList));
    setUploadMsg(`Added ${res.added} video(s). ${res.duplicates > 0 ? `${res.duplicates} duplicate skipped.` : ''}`);
    setUploading(false);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importUrl.trim()) return;
    await importAuthorizedVideo(importUrl, '');
    setImportUrl('');
    setShowUrlImport(false);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return videos
      .filter((v) => (statusFilter === 'all' ? true : v.status === statusFilter))
      .filter(
        (v) =>
          !q ||
          v.fileName.toLowerCase().includes(q) ||
          v.captions?.selectedTitle?.toLowerCase().includes(q) ||
          v.analysis?.topic?.toLowerCase().includes(q)
      );
  }, [videos, statusFilter, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Compact Drag & Drop Uploader */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`glass-card flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-dashed p-6 transition sm:flex-row ${
          dragging ? 'border-violet-400 bg-violet-500/10' : 'border-slate-700/80'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*"
          multiple
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-500/20 text-violet-400">
            <UploadCloud className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Drop videos here or click to upload (up to 50 at once)
            </h2>
            <p className="text-xs text-slate-400">
              Supports MP4, MOV, WebM • Automatic duplicate detection & thumbnail extraction
            </p>
            {uploadMsg && <p className="mt-1 text-xs text-emerald-400">{uploadMsg}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="btn-primary text-xs"
          >
            {uploading ? 'Processing...' : 'Select Videos'}
          </button>
          <button
            onClick={() => setShowUrlImport((s) => !s)}
            className="btn-secondary text-xs"
          >
            <Link2 className="h-3.5 w-3.5" /> Import URL
          </button>
        </div>
      </div>

      {showUrlImport && (
        <form onSubmit={handleImport} className="glass-card flex flex-col gap-2 rounded-2xl p-4 sm:flex-row">
          <input
            type="url"
            required
            placeholder="https://your-cdn.com/video.mp4 (owned/authorized HTTPS video URL)"
            value={importUrl}
            onChange={(e) => setImportUrl(e.target.value)}
            className="input-dark flex-1"
          />
          <button type="submit" className="btn-primary text-xs">
            Import Video
          </button>
        </form>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                statusFilter === f.id
                  ? 'bg-violet-600 text-white'
                  : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search videos..."
              className="input-dark w-52 py-1.5 pl-9 text-xs"
            />
          </div>
          {videos.length > 0 && (
            <button onClick={() => exportVideosToCsv(filtered)} className="btn-secondary py-1.5 text-xs">
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          )}
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-500/35 bg-violet-500/10 px-4 py-2.5 text-xs">
          <span className="font-semibold text-violet-200">{selectedIds.length} selected</span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => selectedIds.forEach((id) => void analyzeVideo(id))}
              className="btn-secondary py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-blue-400" /> Analyse Selected
            </button>
            <button
              onClick={() => {
                updateVideoStatus(selectedIds, 'approved');
                setSelectedIds([]);
              }}
              className="btn-primary py-1.5 text-xs"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Approve Selected
            </button>
            <button
              onClick={() => setRoute('schedule')}
              className="btn-secondary py-1.5 text-xs"
            >
              Schedule
            </button>
            <button
              onClick={() => {
                deleteVideos(selectedIds);
                setSelectedIds([]);
              }}
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Video Grid */}
      {filtered.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-2xl py-16 text-center">
          <Film className="h-10 w-10 text-slate-600" />
          <p className="mt-2 text-sm text-slate-400">No videos yet. Drop videos above to start.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((v) => {
            const selected = selectedIds.includes(v.id);
            return (
              <div
                key={v.id}
                className={`glass-card overflow-hidden rounded-2xl transition ${
                  selected ? 'ring-2 ring-violet-500' : ''
                }`}
              >
                <div className="relative h-48 bg-[#0b0d16]">
                  {v.thumbnailUrl ? (
                    <img src={v.thumbnailUrl} alt={v.fileName} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Film className="h-8 w-8 text-slate-600" />
                    </div>
                  )}
                  <button
                    onClick={() => toggleSelect(v.id)}
                    className="absolute left-2.5 top-2.5 rounded-lg bg-black/60 p-1.5 text-white"
                  >
                    {selected ? (
                      <CheckSquare className="h-4 w-4 text-violet-400" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                  <span className="absolute right-2.5 top-2.5 rounded-full bg-black/75 px-2 py-0.5 text-[10px] font-semibold uppercase text-violet-300">
                    {v.status.replace(/_/g, ' ')}
                  </span>
                  <span className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-mono text-white">
                    {formatDuration(v.durationSec)}
                  </span>
                </div>

                <div className="p-3.5">
                  <div className="truncate text-sm font-semibold text-white">
                    {v.captions?.selectedTitle || v.fileName}
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-slate-400">
                    <span>{v.analysis?.topic || 'Not analysed yet'}</span>
                    <span>{formatBytes(v.fileSize)}</span>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => openVideoEditor(v.id)}
                      className="btn-primary flex-1 py-1.5 text-xs"
                    >
                      Open in AI Studio
                    </button>
                    <button
                      onClick={() => deleteVideos([v.id])}
                      className="btn-secondary p-1.5 text-slate-400 hover:text-rose-400"
                      title="Delete"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
