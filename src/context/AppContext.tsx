import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { auth, storage, isFirebaseConfigured } from '../lib/firebase';
import type {
  ActivityLog,
  AnalyticsSnapshot,
  AppRoute,
  CaptionLanguage,
  CaptionStyle,
  CaptionTemplate,
  GeneratedCaptions,
  HashtagCollection,
  NotificationItem,
  ScheduledPost,
  SchedulePreset,
  SocialAccount,
  SocialPlatform,
  SystemHealth,
  UploadBatch,
  UserSettings,
  VideoAnalysis,
  VideoItem,
  VideoStatus,
} from '../types';
import { computeFileChecksum, extractVideoMetadataAndFrames } from '../utils/videoUtils';

const DEFAULT_SETTINGS: UserSettings = {
  appName: 'ViralFlow AI',
  timezone: 'Asia/Kolkata',
  defaultLanguage: 'English',
  defaultCaptionStyle: 'viral_hook',
  geminiModel: 'gemini-2.5-flash',
  defaultHashtagCount: 15,
  preferredTone: 'Engaging & Authentic',
  maxBatchSize: 50,
  allowedFormats: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'],
  defaultPlatforms: ['instagram', 'facebook'],
  defaultScheduleTimes: ['12:00', '19:00'],
  autoPublishEnabled: true,
  requireApprovalBeforePublish: true,
  schedulingPaused: false,
};

const DEFAULT_HASHTAG_COLLECTIONS: HashtagCollection[] = [
  {
    id: 'hc_tech',
    name: 'AI & Tech Creators',
    category: 'Technology',
    tags: ['#AI', '#ArtificialIntelligence', '#TechTools', '#Automation', '#Productivity', '#FutureOfWork'],
  },
  {
    id: 'hc_growth',
    name: 'Creator Growth',
    category: 'Marketing',
    tags: ['#ContentCreator', '#ReelsTips', '#SocialMediaGrowth', '#CreatorEconomy', '#ViralReels'],
  },
];

const DEFAULT_CAPTION_TEMPLATES: CaptionTemplate[] = [
  {
    id: 'tpl_hook_value',
    name: 'Hook + 3 Takeaways + CTA',
    style: 'educational',
    template: '{{HOOK}}\n\nHere is what you need to know:\n• Point 1\n• Point 2\n• Point 3\n\n{{CTA}}',
  },
  {
    id: 'tpl_story',
    name: 'Mini Story Arc',
    style: 'storytelling',
    template: '{{HOOK}}\n\nMost people miss this part...\n\n{{CTA}}',
  },
];

const DEFAULT_SCHEDULE_PRESETS: SchedulePreset[] = [
  {
    id: 'preset_twice_daily',
    name: 'Twice Daily (12 PM & 7 PM IST)',
    postsPerDay: 2,
    times: ['12:00', '19:00'],
    weekdays: [0, 1, 2, 3, 4, 5, 6],
  },
  {
    id: 'preset_weekdays',
    name: 'Weekdays Prime (6 PM IST)',
    postsPerDay: 1,
    times: ['18:00'],
    weekdays: [1, 2, 3, 4, 5],
  },
];

interface AppContextValue {
  route: AppRoute;
  setRoute: (r: AppRoute) => void;
  selectedVideoId: string | null;
  setSelectedVideoId: (id: string | null) => void;
  openVideoEditor: (id: string) => void;

  // Auth
  user: User | null;
  userId: string;
  authLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;

  // System
  systemHealth: SystemHealth;
  refreshHealth: () => Promise<void>;

  // Data
  videos: VideoItem[];
  batches: UploadBatch[];
  accounts: SocialAccount[];
  scheduledPosts: ScheduledPost[];
  analytics: AnalyticsSnapshot[];
  activityLogs: ActivityLog[];
  notifications: NotificationItem[];
  settings: UserSettings;
  hashtagCollections: HashtagCollection[];
  captionTemplates: CaptionTemplate[];
  schedulePresets: SchedulePreset[];

  // Actions
  uploadVideos: (files: File[]) => Promise<{ added: number; duplicates: number; rejected: number }>;
  importAuthorizedVideo: (url: string, title: string) => Promise<void>;
  replaceVideoFile: (videoId: string, file: File) => Promise<void>;
  deleteVideos: (videoIds: string[]) => void;
  updateVideoStatus: (videoIds: string[], status: VideoStatus) => void;
  updateVideo: (videoId: string, patch: Partial<VideoItem>) => void;

  // AI
  analyzeVideo: (videoId: string, userNotes?: string) => Promise<void>;
  generateCaptions: (
    videoId: string,
    opts?: {
      style?: CaptionStyle;
      language?: CaptionLanguage;
      action?: 'all' | 'title' | 'caption' | 'hashtags' | 'ideas' | 'improve_hook' | 'shorten';
    }
  ) => Promise<void>;

  // Meta Accounts & Publishing
  connectMetaAccount: () => Promise<void>;
  disconnectAccount: (accountId: string) => void;
  publishNow: (videoId: string, platforms: SocialPlatform[]) => Promise<void>;

  // Scheduling
  scheduleBatch: (params: {
    videoIds: string[];
    platforms: SocialPlatform[];
    startDate: string;
    times: string[];
    weekdays: number[];
    timezone: string;
  }) => void;
  reschedulePost: (postId: string, platform: SocialPlatform, newIsoDate: string) => void;
  cancelScheduledPost: (postId: string) => void;
  togglePausePost: (postId: string) => void;
  undoLastScheduleChange: () => void;
  canUndoSchedule: boolean;

  // Settings & Extras
  updateSettings: (patch: Partial<UserSettings>) => void;
  markAllNotificationsRead: () => void;
  addNotification: (n: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => void;
  addHashtagCollection: (c: Omit<HashtagCollection, 'id'>) => void;
  deleteHashtagCollection: (id: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEY = 'viralflow_workspace_v1';

function loadPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function savePersisted<T>(key: string, value: T): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${key}`, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>('dashboard');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(isFirebaseConfigured);

  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    geminiConfigured: false,
    geminiModel: 'gemini-2.5-flash',
    metaConfigured: false,
    firebaseClientConfigured: isFirebaseConfigured,
    firebaseAdminConfigured: false,
    cronConfigured: false,
    serverTime: new Date().toISOString(),
  });

  const [videos, setVideos] = useState<VideoItem[]>(() => loadPersisted('videos', []));
  const [batches, setBatches] = useState<UploadBatch[]>(() => loadPersisted('batches', []));
  const [accounts, setAccounts] = useState<SocialAccount[]>(() => loadPersisted('accounts', []));
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPost[]>(() =>
    loadPersisted('scheduledPosts', [])
  );
  const [previousScheduledPosts, setPreviousScheduledPosts] = useState<ScheduledPost[] | null>(null);
  const [analytics] = useState<AnalyticsSnapshot[]>(() => loadPersisted('analytics', []));
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(() =>
    loadPersisted('activityLogs', [])
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadPersisted('notifications', [])
  );
  const [settings, setSettings] = useState<UserSettings>(() =>
    loadPersisted('settings', DEFAULT_SETTINGS)
  );
  const [hashtagCollections, setHashtagCollections] = useState<HashtagCollection[]>(() =>
    loadPersisted('hashtagCollections', DEFAULT_HASHTAG_COLLECTIONS)
  );
  const [captionTemplates] = useState<CaptionTemplate[]>(DEFAULT_CAPTION_TEMPLATES);
  const [schedulePresets] = useState<SchedulePreset[]>(DEFAULT_SCHEDULE_PRESETS);

  // Persist workspace state
  useEffect(() => savePersisted('videos', videos), [videos]);
  useEffect(() => savePersisted('batches', batches), [batches]);
  useEffect(() => savePersisted('accounts', accounts), [accounts]);
  useEffect(() => savePersisted('scheduledPosts', scheduledPosts), [scheduledPosts]);
  useEffect(() => savePersisted('activityLogs', activityLogs), [activityLogs]);
  useEffect(() => savePersisted('notifications', notifications), [notifications]);
  useEffect(() => savePersisted('settings', settings), [settings]);
  useEffect(() => savePersisted('hashtagCollections', hashtagCollections), [hashtagCollections]);

  const userId = user?.uid || 'local-workspace-user';

  const addNotification = useCallback(
    (n: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => {
      const item: NotificationItem = {
        ...n,
        id: `notif_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => [item, ...prev].slice(0, 50));
    },
    []
  );

  const logActivity = useCallback(
    (entry: Omit<ActivityLog, 'id' | 'userId' | 'timestamp'>) => {
      const log: ActivityLog = {
        ...entry,
        id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        userId,
        timestamp: new Date().toISOString(),
      };
      setActivityLogs((prev) => [log, ...prev].slice(0, 100));
    },
    [userId]
  );

  const refreshHealth = useCallback(async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = (await res.json()) as SystemHealth;
        setSystemHealth(data);
      }
    } catch {
      // Backend API may not be running in pure static preview
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    const params = new URLSearchParams(window.location.search);
    if (params.get('meta_error')) {
      addNotification({
        title: 'Meta Connection Error',
        message: params.get('meta_error') || 'OAuth failed',
        severity: 'error',
      });
      window.history.replaceState({}, '', window.location.pathname);
    } else if (params.get('meta_connected')) {
      addNotification({
        title: 'Meta Account Connected',
        message: 'OAuth completed. Your Instagram/Facebook session is active on the server.',
        severity: 'success',
      });
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, [refreshHealth, addNotification]);

  useEffect(() => {
    if (!auth) {
      setAuthLoading(false);
      return;
    }
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthLoading(false);
    });
    return unsub;
  }, []);

  const signIn = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    await signInWithEmailAndPassword(auth, email, password);
  };

  const signUp = async (email: string, password: string) => {
    if (!auth) throw new Error('Firebase Auth is not configured.');
    await createUserWithEmailAndPassword(auth, email, password);
  };

  const signOut = async () => {
    if (auth) await firebaseSignOut(auth);
  };

  const openVideoEditor = (id: string) => {
    setSelectedVideoId(id);
    setRoute('editor');
  };

  const uploadVideos = async (files: File[]) => {
    const batchId = `batch_${Date.now()}`;
    const maxBatch = settings.maxBatchSize || 50;
    const slice = files.slice(0, maxBatch);

    let added = 0;
    let duplicates = 0;
    let rejected = 0;

    const batch: UploadBatch = {
      id: batchId,
      userId,
      totalFiles: slice.length,
      completedFiles: 0,
      failedFiles: 0,
      status: 'uploading',
      createdAt: new Date().toISOString(),
    };
    setBatches((prev) => [batch, ...prev]);

    const existingChecksums = new Set(videos.map((v) => v.checksum));

    for (const file of slice) {
      if (!file.type.startsWith('video/')) {
        rejected++;
        continue;
      }

      const checksum = await computeFileChecksum(file);
      if (existingChecksums.has(checksum)) {
        duplicates++;
        addNotification({
          title: 'Duplicate Video Skipped',
          message: `${file.name} matches an already uploaded video (SHA-256 checksum).`,
          severity: 'warning',
        });
        continue;
      }
      existingChecksums.add(checksum);

      const videoId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const localUrl = URL.createObjectURL(file);
      const meta = await extractVideoMetadataAndFrames(file, 5);

      const newVideo: VideoItem = {
        id: videoId,
        userId,
        batchId,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        checksum,
        durationSec: meta.durationSec,
        width: meta.width,
        height: meta.height,
        thumbnailUrl: meta.thumbnailUrl,
        videoUrl: localUrl,
        sourceType: 'upload',
        status: 'unanalysed',
        uploadProgress: storage && user ? 10 : 100,
        selectedPlatforms: settings.defaultPlatforms,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      // Cache sampled frames in sessionStorage (or memory) for Gemini analysis
      try {
        sessionStorage.setItem(`vf_frames_${videoId}`, JSON.stringify(meta.sampledFrames));
      } catch {
        // ignore if sessionStorage full
      }

      setVideos((prev) => [newVideo, ...prev]);
      added++;

      logActivity({
        type: 'video_uploaded',
        title: 'Video uploaded',
        description: `${file.name} (${Math.round(meta.durationSec)}s, ${meta.width}x${meta.height})`,
        videoId,
      });

      // Upload to Firebase Storage if configured & signed in
      if (storage && user) {
        const storagePath = `users/${user.uid}/videos/${videoId}_${file.name}`;
        const storageRef = ref(storage, storagePath);
        const task = uploadBytesResumable(storageRef, file);

        task.on(
          'state_changed',
          (snap) => {
            const pct = Math.round((snap.bytesTransferred / snap.totalBytes) * 100);
            setVideos((prev) =>
              prev.map((v) => (v.id === videoId ? { ...v, uploadProgress: pct } : v))
            );
          },
          (err) => {
            setVideos((prev) =>
              prev.map((v) =>
                v.id === videoId
                  ? { ...v, errorMessage: err.message, uploadProgress: 0 }
                  : v
              )
            );
          },
          async () => {
            const downloadUrl = await getDownloadURL(task.snapshot.ref);
            setVideos((prev) =>
              prev.map((v) =>
                v.id === videoId
                  ? { ...v, videoUrl: downloadUrl, storagePath, uploadProgress: 100 }
                  : v
              )
            );
          }
        );
      }

      // Automatically trigger Gemini AI analysis if server is configured
      if (systemHealth.geminiConfigured) {
        void analyzeVideoInternal(newVideo, meta.sampledFrames);
      }
    }

    setBatches((prev) =>
      prev.map((b) =>
        b.id === batchId
          ? {
              ...b,
              completedFiles: added,
              failedFiles: rejected,
              status: rejected > 0 ? 'partial_error' : 'completed',
            }
          : b
      )
    );

    return { added, duplicates, rejected };
  };

  const importAuthorizedVideo = async (url: string, title: string) => {
    const cleanUrl = url.trim();
    if (!cleanUrl.startsWith('https://')) {
      throw new Error('Only direct HTTPS video URLs that you own or have permission to use are supported.');
    }

    const videoId = `vid_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const fileName = title.trim() || cleanUrl.split('/').pop() || 'imported-video.mp4';

    const newVideo: VideoItem = {
      id: videoId,
      userId,
      fileName,
      fileSize: 0,
      mimeType: 'video/mp4',
      checksum: `url_${cleanUrl}`,
      durationSec: 0,
      width: 1080,
      height: 1920,
      thumbnailUrl: '',
      videoUrl: cleanUrl,
      sourceType: 'authorized_url',
      status: 'unanalysed',
      uploadProgress: 100,
      selectedPlatforms: settings.defaultPlatforms,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    setVideos((prev) => [newVideo, ...prev]);
    logActivity({
      type: 'video_uploaded',
      title: 'Authorized video imported',
      description: fileName,
      videoId,
    });
  };

  const replaceVideoFile = async (videoId: string, file: File) => {
    const checksum = await computeFileChecksum(file);
    const meta = await extractVideoMetadataAndFrames(file, 5);
    const localUrl = URL.createObjectURL(file);

    try {
      sessionStorage.setItem(`vf_frames_${videoId}`, JSON.stringify(meta.sampledFrames));
    } catch {
      // ignore
    }

    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              fileName: file.name,
              fileSize: file.size,
              mimeType: file.type,
              checksum,
              durationSec: meta.durationSec,
              width: meta.width,
              height: meta.height,
              thumbnailUrl: meta.thumbnailUrl,
              videoUrl: localUrl,
              status: 'unanalysed',
              updatedAt: new Date().toISOString(),
            }
          : v
      )
    );
  };

  const deleteVideos = (videoIds: string[]) => {
    const set = new Set(videoIds);
    setVideos((prev) => prev.filter((v) => !set.has(v.id)));
    setScheduledPosts((prev) => prev.filter((p) => !set.has(p.videoId)));
  };

  const updateVideoStatus = (videoIds: string[], status: VideoStatus) => {
    const set = new Set(videoIds);
    setVideos((prev) =>
      prev.map((v) =>
        set.has(v.id) ? { ...v, status, updatedAt: new Date().toISOString() } : v
      )
    );
  };

  const updateVideo = (videoId: string, patch: Partial<VideoItem>) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId ? { ...v, ...patch, updatedAt: new Date().toISOString() } : v
      )
    );
  };

  const analyzeVideoInternal = async (
    targetVideo: VideoItem,
    framesOverride?: string[],
    userNotes?: string
  ) => {
    setVideos((prev) =>
      prev.map((v) =>
        v.id === targetVideo.id ? { ...v, status: 'analysing', errorMessage: undefined } : v
      )
    );

    let frames = framesOverride || [];
    if (frames.length === 0) {
      try {
        const cached = sessionStorage.getItem(`vf_frames_${targetVideo.id}`);
        if (cached) frames = JSON.parse(cached) as string[];
      } catch {
        // ignore
      }
    }
    if (frames.length === 0 && targetVideo.thumbnailUrl) {
      frames = [targetVideo.thumbnailUrl];
    }

    const res = await fetch('/api/ai/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId: targetVideo.id,
        fileName: targetVideo.fileName,
        durationSec: targetVideo.durationSec,
        width: targetVideo.width,
        height: targetVideo.height,
        frames,
        userNotes,
        model: settings.geminiModel,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      const msg = data.message || data.error || 'Gemini analysis failed';
      setVideos((prev) =>
        prev.map((v) =>
          v.id === targetVideo.id ? { ...v, status: 'failed', errorMessage: msg } : v
        )
      );
      addNotification({
        title: 'AI Analysis Failed',
        message: msg,
        severity: 'error',
      });
      throw new Error(msg);
    }

    const analysis = data as VideoAnalysis;
    setVideos((prev) =>
      prev.map((v) =>
        v.id === targetVideo.id
          ? {
              ...v,
              analysis,
              status: 'ready_for_review',
              errorMessage: undefined,
              updatedAt: new Date().toISOString(),
            }
          : v
      )
    );

    logActivity({
      type: 'ai_analysis_completed',
      title: 'AI analysis completed',
      description: `${targetVideo.fileName} categorized as ${analysis.category} (${analysis.topic})`,
      videoId: targetVideo.id,
    });
  };

  const analyzeVideo = async (videoId: string, userNotes?: string) => {
    const target = videos.find((v) => v.id === videoId);
    if (!target) return;
    await analyzeVideoInternal(target, undefined, userNotes);
  };

  const generateCaptions: AppContextValue['generateCaptions'] = async (videoId, opts) => {
    const target = videos.find((v) => v.id === videoId);
    if (!target) return;
    if (!target.analysis) {
      throw new Error('Please run AI Video Analysis before generating captions.');
    }

    const res = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoId,
        analysis: target.analysis,
        style: opts?.style || settings.defaultCaptionStyle,
        language: opts?.language || settings.defaultLanguage,
        action: opts?.action || 'all',
        currentContent: target.captions
          ? {
              selectedTitle: target.captions.selectedTitle,
              instagramHook: target.captions.instagramHook,
              instagramCaption: target.captions.instagramCaption,
              facebookDescription: target.captions.facebookDescription,
            }
          : undefined,
        model: settings.geminiModel,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      const msg = data.message || data.error || 'Caption generation failed';
      addNotification({
        title: 'Caption Generation Failed',
        message: msg,
        severity: 'error',
      });
      throw new Error(msg);
    }

    const captions = data as GeneratedCaptions;
    setVideos((prev) =>
      prev.map((v) =>
        v.id === videoId
          ? {
              ...v,
              captions,
              status: v.status === 'unanalysed' ? 'ready_for_review' : v.status,
              updatedAt: new Date().toISOString(),
            }
          : v
      )
    );

    logActivity({
      type: 'caption_generated',
      title: 'Captions & hashtags generated',
      description: `Generated ${captions.language} (${captions.style}) content for ${target.fileName}`,
      videoId,
    });
  };

  const connectMetaAccount = async () => {
    const res = await fetch('/api/meta/auth-url');
    const data = await res.json();
    if (!res.ok) {
      addNotification({
        title: 'Meta OAuth Needs Configuration',
        message: data.message || 'Configure META_APP_ID and META_APP_SECRET on the server.',
        severity: 'warning',
      });
      throw new Error(data.message || 'Meta OAuth not configured');
    }
    window.location.href = data.authUrl;
  };

  const disconnectAccount = (accountId: string) => {
    setAccounts((prev) => prev.filter((a) => a.id !== accountId));
  };

  const publishNow = async (videoId: string, platforms: SocialPlatform[]) => {
    const video = videos.find((v) => v.id === videoId);
    if (!video) return;

    if (settings.requireApprovalBeforePublish && video.status !== 'approved' && video.status !== 'scheduled') {
      throw new Error('Video must be approved before publishing (per your Publishing Settings).');
    }

    for (const platform of platforms) {
      const account = accounts.find((a) => a.platform === platform && a.status === 'connected');
      const captionText =
        platform === 'instagram'
          ? `${video.captions?.instagramHook || ''}\n\n${video.captions?.instagramCaption || ''}\n\n${video.captions?.instagramCta || ''}\n\n${(video.captions?.selectedHashtags || []).join(' ')}`.trim()
          : `${video.captions?.facebookDescription || ''}\n\n${(video.captions?.selectedHashtags || []).slice(0, 8).join(' ')}`.trim();

      const res = await fetch('/api/meta/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          platform,
          accountId: account?.accountId || '',
          videoUrl: video.videoUrl,
          title: video.captions?.selectedTitle || video.fileName,
          caption: captionText,
          idempotencyKey: `pub_${video.id}_${platform}_${Date.now()}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.message || data.error || `Failed to publish to ${platform}`;
        logActivity({
          type: 'publishing_failed',
          title: `${platform} publishing failed`,
          description: msg,
          videoId,
          platform,
        });
        addNotification({
          title: `${platform} Publishing Failed`,
          message: msg,
          severity: 'error',
        });
        setVideos((prev) =>
          prev.map((v) => (v.id === videoId ? { ...v, status: 'failed', errorMessage: msg } : v))
        );
        throw new Error(msg);
      }

      logActivity({
        type: 'post_published',
        title: `Published to ${platform}`,
        description: `Post ID: ${data.platformPostId}`,
        videoId,
        platform,
      });
      setVideos((prev) =>
        prev.map((v) => (v.id === videoId ? { ...v, status: 'published', errorMessage: undefined } : v))
      );
    }
  };

  const scheduleBatch: AppContextValue['scheduleBatch'] = ({
    videoIds,
    platforms,
    startDate,
    times,
    weekdays,
    timezone,
  }) => {
    setPreviousScheduledPosts(scheduledPosts);

    const sortedTimes = [...times].sort();
    const start = new Date(`${startDate}T00:00:00`);
    const slots: Date[] = [];

    let cursor = new Date(start);
    let guard = 0;
    while (slots.length < videoIds.length && guard < 365) {
      if (weekdays.includes(cursor.getDay())) {
        for (const t of sortedTimes) {
          const [hh, mm] = t.split(':').map(Number);
          const slotDate = new Date(cursor);
          slotDate.setHours(hh || 12, mm || 0, 0, 0);
          slots.push(slotDate);
          if (slots.length >= videoIds.length) break;
        }
      }
      cursor.setDate(cursor.getDate() + 1);
      guard++;
    }

    const existingKeys = new Set(scheduledPosts.map((p) => p.idempotencyKey));
    const newPosts: ScheduledPost[] = [];

    videoIds.forEach((vidId, idx) => {
      const video = videos.find((v) => v.id === vidId);
      if (!video) return;
      const slot = slots[idx] || new Date();
      const iso = slot.toISOString();
      const idempotencyKey = `sched_${vidId}_${iso.slice(0, 16)}`;
      if (existingKeys.has(idempotencyKey)) return;

      const igCaption = video.captions
        ? `${video.captions.instagramHook}\n\n${video.captions.instagramCaption}\n\n${video.captions.instagramCta}`
        : video.fileName;
      const fbCaption = video.captions?.facebookDescription || video.fileName;

      newPosts.push({
        id: `sp_${Date.now()}_${idx}`,
        userId,
        videoId: vidId,
        videoTitle: video.captions?.selectedTitle || video.fileName,
        thumbnailUrl: video.thumbnailUrl,
        idempotencyKey,
        timezone,
        paused: false,
        targets: platforms.map((p) => ({
          platform: p,
          title: video.captions?.selectedTitle || video.fileName,
          caption: p === 'instagram' ? igCaption : fbCaption,
          hashtags: video.captions?.selectedHashtags || [],
          scheduledAt: iso,
          status: 'scheduled',
          retryCount: 0,
        })),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      logActivity({
        type: 'post_scheduled',
        title: 'Post scheduled',
        description: `${video.captions?.selectedTitle || video.fileName} scheduled for ${slot.toLocaleString()}`,
        videoId: vidId,
      });
    });

    setScheduledPosts((prev) => [...newPosts, ...prev]);
    updateVideoStatus(videoIds, 'scheduled');
    addNotification({
      title: 'Batch Scheduled',
      message: `Scheduled ${newPosts.length} video(s) across ${platforms.join(' & ')}.`,
      severity: 'success',
    });
  };

  const reschedulePost = (postId: string, platform: SocialPlatform, newIsoDate: string) => {
    setPreviousScheduledPosts(scheduledPosts);
    setScheduledPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              updatedAt: new Date().toISOString(),
              targets: post.targets.map((t) =>
                t.platform === platform ? { ...t, scheduledAt: newIsoDate } : t
              ),
            }
          : post
      )
    );
  };

  const cancelScheduledPost = (postId: string) => {
    setPreviousScheduledPosts(scheduledPosts);
    const target = scheduledPosts.find((p) => p.id === postId);
    setScheduledPosts((prev) => prev.filter((p) => p.id !== postId));
    if (target) {
      updateVideoStatus([target.videoId], 'approved');
    }
  };

  const togglePausePost = (postId: string) => {
    setScheduledPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, paused: !p.paused } : p))
    );
  };

  const undoLastScheduleChange = () => {
    if (!previousScheduledPosts) return;
    setScheduledPosts(previousScheduledPosts);
    setPreviousScheduledPosts(null);
    addNotification({
      title: 'Schedule Reverted',
      message: 'Restored previous scheduling state.',
      severity: 'info',
    });
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    logActivity({
      type: 'settings_updated',
      title: 'Settings updated',
      description: 'Workspace configuration saved.',
    });
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const addHashtagCollection = (c: Omit<HashtagCollection, 'id'>) => {
    setHashtagCollections((prev) => [...prev, { ...c, id: `hc_${Date.now()}` }]);
  };

  const deleteHashtagCollection = (id: string) => {
    setHashtagCollections((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <AppContext.Provider
      value={{
        route,
        setRoute,
        selectedVideoId,
        setSelectedVideoId,
        openVideoEditor,
        user,
        userId,
        authLoading,
        signIn,
        signUp,
        signOut,
        systemHealth,
        refreshHealth,
        videos,
        batches,
        accounts,
        scheduledPosts,
        analytics,
        activityLogs,
        notifications,
        settings,
        hashtagCollections,
        captionTemplates,
        schedulePresets,
        uploadVideos,
        importAuthorizedVideo,
        replaceVideoFile,
        deleteVideos,
        updateVideoStatus,
        updateVideo,
        analyzeVideo,
        generateCaptions,
        connectMetaAccount,
        disconnectAccount,
        publishNow,
        scheduleBatch,
        reschedulePost,
        cancelScheduledPost,
        togglePausePost,
        undoLastScheduleChange,
        canUndoSchedule: Boolean(previousScheduledPosts),
        updateSettings,
        markAllNotificationsRead,
        addNotification,
        addHashtagCollection,
        deleteHashtagCollection,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
