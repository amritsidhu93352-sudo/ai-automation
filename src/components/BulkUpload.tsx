import React, { useRef, useState } from 'react';
import {
  UploadCloud,
  FileVideo,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  Link2,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatBytes, formatDuration } from '../utils/videoUtils';

export const BulkUpload: React.FC = () => {
  const {
    videos,
    batches,
    settings,
    uploadVideos,
    importAuthorizedVideo,
    replaceVideoFile,
    deleteVideos,
    analyzeVideo,
    openVideoEditor,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [batchSummary, setBatchSummary] = useState<string | null>(null);

  const [importUrl, setImportUrl] = useState('');
  const [importTitle, setImportTitle] = useState('');
  const [importError, setImportError] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    setBatchSummary(null);
    const files = Array.from(fileList);
    const res = await uploadVideos(files);
    setBatchSummary(
      `Processed ${files.length} file(s): ${res.added} added, ${res.duplicates} duplicate(s) skipped, ${res.rejected} unsupported.`
    );
    setUploading(false);
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportError(null);
    try {
      await importAuthorizedVideo(importUrl, importTitle);
      setImportUrl('');
      setImportTitle('');
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import video');
    }
  };

  const latestBatch = batches[0];
  const overallProgress =
    latestBatch && latestBatch.totalFiles > 0
      ? Math.round((latestBatch.completedFiles / latestBatch.totalFiles) * 100)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Drag & Drop Zone */}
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
          onClick={() => fileInputRef.current?.click()}
          className={`glass-card flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-10 text-center transition lg:col-span-2 ${
            dragging
              ? 'border-violet-400 bg-violet-500/10'
              : 'border-slate-700/80 hover:border-violet-500/50'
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
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600/25 to-blue-600/20 text-violet-400">
            <UploadCloud className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-white">
            Drag & Drop up to {settings.maxBatchSize} Videos Simultaneously
          </h2>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Supports MP4, MOV, WebM, and M4V. Automatic SHA-256 duplicate detection, thumbnail extraction, duration & resolution inspection, and Gemini AI analysis.
          </p>
          <button type="button" className="btn-primary mt-5">
            {uploading ? 'Processing Batch...' : 'Select Videos from Device'}
          </button>

          {batchSummary && (
            <div className="mt-4 rounded-xl border border-violet-500/30 bg-violet-500/10 px-4 py-2 text-xs text-violet-200">
              {batchSummary}
            </div>
          )}
        </div>

        {/* Authorized Video Import */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Link2 className="h-4 w-4 text-blue-400" />
            Import Authorized Video URL
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            Import direct HTTPS video files that you own or have explicit permission to use (e.g., Firebase Storage, S3, CDN). Scraping or bypassing platform restrictions is not supported.
          </p>
          <form onSubmit={handleImport} className="mt-4 space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Direct HTTPS Video URL
              </label>
              <input
                type="url"
                required
                placeholder="https://cdn.yourdomain.com/reel.mp4"
                value={importUrl}
                onChange={(e) => setImportUrl(e.target.value)}
                className="input-dark"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Title / Label (optional)
              </label>
              <input
                type="text"
                placeholder="AI Productivity Reel #1"
                value={importTitle}
                onChange={(e) => setImportTitle(e.target.value)}
                className="input-dark"
              />
            </div>
            {importError && <div className="text-xs text-rose-400">{importError}</div>}
            <button type="submit" className="btn-secondary w-full">
              Import Authorized Video
            </button>
          </form>

          <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-800 bg-[#0b0d16] p-3 text-[11px] text-slate-400">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <span>
              SHA-256 checksums prevent accidental duplicate uploads across your library.
            </span>
          </div>
        </div>
      </div>

      {/* Overall Batch Progress */}
      {latestBatch && (
        <div className="glass-card rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-white">
              Latest Batch ({latestBatch.completedFiles}/{latestBatch.totalFiles} processed)
            </span>
            <span className="text-violet-300">{overallProgress}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-blue-500 transition-all"
              style={{ width: `${overallProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Hidden Replace Input */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && replaceTargetId) {
            void replaceVideoFile(replaceTargetId, file);
          }
          setReplaceTargetId(null);
        }}
      />

      {/* Uploaded Queue List */}
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">
            Uploaded Videos ({videos.length})
          </h3>
        </div>
        {videos.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No videos uploaded yet. Drop videos above to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {videos.map((v) => (
              <div
                key={v.id}
                className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#0b0d16] p-3"
              >
                <div className="flex gap-3">
                  {v.thumbnailUrl ? (
                    <img
                      src={v.thumbnailUrl}
                      alt={v.fileName}
                      className="h-20 w-14 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg bg-slate-800">
                      <FileVideo className="h-6 w-6 text-slate-500" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-white">{v.fileName}</div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {formatDuration(v.durationSec)} • {v.width}x{v.height} • {formatBytes(v.fileSize)}
                    </div>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      <span className="rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-300">
                        {v.status.replace(/_/g, ' ')}
                      </span>
                      {v.uploadProgress === 100 ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <span className="text-[10px] text-violet-400">{v.uploadProgress}%</span>
                      )}
                    </div>
                    {v.errorMessage && (
                      <div className="mt-1 flex items-center gap-1 text-[11px] text-rose-400">
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        <span className="truncate">{v.errorMessage}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-800/80 pt-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openVideoEditor(v.id)}
                      className="rounded-lg bg-violet-500/15 px-2.5 py-1 text-[11px] font-medium text-violet-300 hover:bg-violet-500/25"
                    >
                      Open Studio
                    </button>
                    <button
                      onClick={() => void analyzeVideo(v.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                      title="Run Gemini AI Analysis"
                    >
                      <Sparkles className="h-3 w-3 text-blue-400" /> Analyse
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => {
                        setReplaceTargetId(v.id);
                        replaceInputRef.current?.click();
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Replace video file"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => deleteVideos([v.id])}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                      title="Remove video"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
