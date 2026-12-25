export type VideoStatus =
  | 'unanalysed'
  | 'analysing'
  | 'ready_for_review'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed'
  | 'rejected'
  | 'draft';

export type SocialPlatform = 'instagram' | 'facebook';

export type CaptionStyle =
  | 'professional'
  | 'educational'
  | 'entertaining'
  | 'viral_hook'
  | 'storytelling'
  | 'minimal';

export type CaptionLanguage = 'English' | 'Hindi' | 'Hinglish' | 'Punjabi';

export type PostPublishStatus =
  | 'pending'
  | 'processing'
  | 'scheduled'
  | 'publishing'
  | 'published'
  | 'failed'
  | 'needs_attention'
  | 'cancelled';

export interface VideoAnalysis {
  id: string;
  videoId: string;
  summary: string;
  mainSubject: string;
  objectsAndPeople: string[];
  mainActivities: string[];
  importantScenes: string[];
  spokenLanguage: string;
  spokenTranscript: string;
  onScreenText: string;
  category: string;
  topic: string;
  toneAndMood: string;
  targetAudience: string;
  contentNiche: string;
  keywords: string[];
  bestSocialAngle: string;
  uncertainties: string[];
  analyzedAt: string;
  modelUsed: string;
}

export interface HashtagGroups {
  broad: string[];
  niche: string[];
  topicSpecific: string[];
}

export interface GeneratedCaptions {
  id: string;
  videoId: string;
  style: CaptionStyle;
  language: CaptionLanguage;
  titles: string[];
  selectedTitle: string;
  instagramHook: string;
  instagramCaption: string;
  instagramCta: string;
  facebookDescription: string;
  hashtags: HashtagGroups;
  selectedHashtags: string[];
  generatedAt: string;
}

export interface VideoItem {
  id: string;
  userId: string;
  batchId?: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  checksum: string;
  durationSec: number;
  width: number;
  height: number;
  thumbnailUrl: string;
  videoUrl: string; // Object URL in browser or Firebase Storage download URL
  storagePath?: string;
  sourceType: 'upload' | 'authorized_url';
  status: VideoStatus;
  uploadProgress: number;
  selectedPlatforms: SocialPlatform[];
  analysis?: VideoAnalysis;
  captions?: GeneratedCaptions;
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UploadBatch {
  id: string;
  userId: string;
  totalFiles: number;
  completedFiles: number;
  failedFiles: number;
  status: 'uploading' | 'processing' | 'completed' | 'partial_error';
  createdAt: string;
}

export interface SocialAccount {
  id: string;
  userId: string;
  platform: SocialPlatform;
  accountId: string;
  accountName: string;
  username: string;
  profilePictureUrl?: string;
  accountType: 'Business' | 'Creator' | 'Page';
  status: 'connected' | 'expired' | 'needs_config';
  tokenExpiresAt?: string;
  permissions: string[];
  connectedAt: string;
}

export interface PlatformScheduleTarget {
  platform: SocialPlatform;
  accountId?: string;
  title: string;
  caption: string;
  hashtags: string[];
  scheduledAt: string; // ISO string
  status: PostPublishStatus;
  platformPostId?: string;
  permalink?: string;
  errorMessage?: string;
  retryCount: number;
  publishedAt?: string;
}

export interface ScheduledPost {
  id: string;
  userId: string;
  videoId: string;
  videoTitle: string;
  thumbnailUrl: string;
  idempotencyKey: string;
  timezone: string;
  targets: PlatformScheduleTarget[];
  paused: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublishedPost {
  id: string;
  userId: string;
  videoId: string;
  scheduledPostId: string;
  platform: SocialPlatform;
  accountId: string;
  platformPostId: string;
  permalink?: string;
  caption: string;
  publishedAt: string;
}

export interface AnalyticsSnapshot {
  id: string;
  userId: string;
  platform: SocialPlatform;
  postId: string;
  videoTitle: string;
  date: string;
  views: number | null;
  reach: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  engagementRate: number | null;
  source: 'meta_graph_api' | 'unavailable';
}

export interface ActivityLog {
  id: string;
  userId: string;
  type:
    | 'video_uploaded'
    | 'ai_analysis_completed'
    | 'caption_generated'
    | 'post_scheduled'
    | 'post_published'
    | 'publishing_failed'
    | 'account_connected'
    | 'settings_updated';
  title: string;
  description: string;
  videoId?: string;
  platform?: SocialPlatform;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  read: boolean;
  createdAt: string;
}

export interface HashtagCollection {
  id: string;
  name: string;
  category: string;
  tags: string[];
}

export interface CaptionTemplate {
  id: string;
  name: string;
  style: CaptionStyle;
  template: string;
}

export interface SchedulePreset {
  id: string;
  name: string;
  postsPerDay: number;
  times: string[]; // HH:mm
  weekdays: number[]; // 0-6
}

export interface UserSettings {
  appName: string;
  timezone: string;
  defaultLanguage: CaptionLanguage;
  defaultCaptionStyle: CaptionStyle;
  geminiModel: string;
  defaultHashtagCount: number;
  preferredTone: string;
  maxBatchSize: number;
  allowedFormats: string[];
  defaultPlatforms: SocialPlatform[];
  defaultScheduleTimes: string[];
  autoPublishEnabled: boolean;
  requireApprovalBeforePublish: boolean;
  schedulingPaused: boolean;
}

export interface SystemHealth {
  geminiConfigured: boolean;
  geminiModel: string;
  metaConfigured: boolean;
  firebaseClientConfigured: boolean;
  firebaseAdminConfigured: boolean;
  cronConfigured: boolean;
  serverTime: string;
}

export type AppRoute =
  | 'dashboard'
  | 'upload'
  | 'library'
  | 'editor'
  | 'scheduler'
  | 'calendar'
  | 'analytics'
  | 'accounts'
  | 'settings';
