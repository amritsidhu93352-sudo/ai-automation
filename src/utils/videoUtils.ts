import type { VideoItem } from '../types';

/**
 * Computes SHA-256 checksum of a File for duplicate detection.
 * For very large files (>150MB), hashes first 5MB + last 5MB + file size + name for speed.
 */
export async function computeFileChecksum(file: File): Promise<string> {
  const CHUNK_LIMIT = 150 * 1024 * 1024;
  let buffer: ArrayBuffer;

  if (file.size <= CHUNK_LIMIT) {
    buffer = await file.arrayBuffer();
  } else {
    const head = await file.slice(0, 5 * 1024 * 1024).arrayBuffer();
    const tail = await file.slice(file.size - 5 * 1024 * 1024).arrayBuffer();
    const meta = new TextEncoder().encode(`${file.size}:${file.type}`);
    const combined = new Uint8Array(head.byteLength + tail.byteLength + meta.byteLength);
    combined.set(new Uint8Array(head), 0);
    combined.set(new Uint8Array(tail), head.byteLength);
    combined.set(meta, head.byteLength + tail.byteLength);
    buffer = combined.buffer;
  }

  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export interface ExtractedVideoMeta {
  durationSec: number;
  width: number;
  height: number;
  thumbnailUrl: string;
  sampledFrames: string[];
}

/**
 * Extracts real duration, resolution, poster thumbnail, and up to 5 sampled JPEG frames
 * from a local video File using an off-screen HTMLVideoElement and Canvas.
 */
export async function extractVideoMetadataAndFrames(
  file: File,
  maxFrames = 5
): Promise<ExtractedVideoMeta> {
  const objectUrl = URL.createObjectURL(file);

  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;
    video.src = objectUrl;

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.remove();
    };

    video.onerror = () => {
      cleanup();
      resolve({
        durationSec: 0,
        width: 0,
        height: 0,
        thumbnailUrl: '',
        sampledFrames: [],
      });
    };

    video.onloadedmetadata = async () => {
      const durationSec = Number.isFinite(video.duration) ? video.duration : 0;
      const width = video.videoWidth || 1080;
      const height = video.videoHeight || 1920;

      const canvas = document.createElement('canvas');
      const targetW = Math.min(width, 640);
      const scale = targetW / (width || 1);
      const targetH = Math.round((height || 640) * scale);
      canvas.width = targetW || 360;
      canvas.height = targetH || 640;
      const ctx = canvas.getContext('2d');

      const frames: string[] = [];
      const sampleCount = durationSec > 1 ? maxFrames : 1;
      const timestamps: number[] = [];

      for (let i = 0; i < sampleCount; i++) {
        const ratio = sampleCount === 1 ? 0.1 : (i + 0.5) / sampleCount;
        timestamps.push(Math.max(0.05, Math.min(durationSec - 0.05, durationSec * ratio)));
      }

      for (const ts of timestamps) {
        await new Promise<void>((resSeek) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            if (ctx) {
              ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
              frames.push(canvas.toDataURL('image/jpeg', 0.72));
            }
            resSeek();
          };
          video.addEventListener('seeked', onSeeked);
          video.currentTime = ts;
        });
      }

      cleanup();
      resolve({
        durationSec,
        width,
        height,
        thumbnailUrl: frames[0] || '',
        sampledFrames: frames,
      });
    };
  });
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function exportVideosToCsv(videos: VideoItem[]): void {
  const headers = [
    'ID',
    'File Name',
    'Status',
    'Duration (s)',
    'Resolution',
    'Size (MB)',
    'Category',
    'Topic',
    'Selected Title',
    'Instagram Caption',
    'Facebook Description',
    'Hashtags',
    'Created At',
  ];

  const escapeCsv = (val: string) => `"${String(val || '').replace(/"/g, '""')}"`;

  const rows = videos.map((v) => [
    v.id,
    v.fileName,
    v.status,
    v.durationSec.toFixed(1),
    `${v.width}x${v.height}`,
    (v.fileSize / (1024 * 1024)).toFixed(2),
    v.analysis?.category || '',
    v.analysis?.topic || '',
    v.captions?.selectedTitle || '',
    v.captions ? `${v.captions.instagramHook}\n${v.captions.instagramCaption}\n${v.captions.instagramCta}` : '',
    v.captions?.facebookDescription || '',
    v.captions?.selectedHashtags.join(' ') || '',
    v.createdAt,
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `viralflow-videos-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
