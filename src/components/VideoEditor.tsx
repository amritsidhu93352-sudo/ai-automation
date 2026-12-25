import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  XCircle,
  Save,
  Send,
  RefreshCw,
  Wand2,
  Scissors,
  Hash,
  Download,
  Instagram,
  Facebook,
  AlertCircle,
  Film,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CaptionLanguage, CaptionStyle, SocialPlatform } from '../types';
import { formatDuration } from '../utils/videoUtils';

const STYLES: Array<{ id: CaptionStyle; label: string }> = [
  { id: 'professional', label: 'Professional' },
  { id: 'educational', label: 'Educational' },
  { id: 'entertaining', label: 'Entertaining' },
  { id: 'viral_hook', label: 'Viral-style Hook' },
  { id: 'storytelling', label: 'Storytelling' },
  { id: 'minimal', label: 'Minimal Caption' },
];

const LANGUAGES: CaptionLanguage[] = ['English', 'Hindi', 'Hinglish', 'Punjabi'];

export const VideoEditor: React.FC = () => {
  const {
    videos,
    selectedVideoId,
    setSelectedVideoId,
    updateVideo,
    updateVideoStatus,
    analyzeVideo,
    generateCaptions,
    publishNow,
    settings,
    hashtagCollections,
    setRoute,
  } = useApp();

  const video = videos.find((v) => v.id === selectedVideoId) || videos[0] || null;

  const [style, setStyle] = useState<CaptionStyle>(settings.defaultCaptionStyle);
  const [language, setLanguage] = useState<CaptionLanguage>(settings.defaultLanguage);
  const [userNotes, setUserNotes] = useState('');
  const [busyAi, setBusyAi] = useState(false);
  const [busyPub, setBusyPub] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  if (!video) {
    return (
      <div className="glass-card flex flex-col items-center justify-center rounded-2xl py-20 text-center">
        <Film className="h-12 w-12 text-slate-600" />
        <h2 className="mt-4 text-lg font-semibold text-white">No Video Selected</h2>
        <p className="mt-1 text-xs text-slate-400">Upload a video first to use the AI Studio & Editor.</p>
        <button onClick={() => setRoute('videos')} className="btn-primary mt-5 text-xs">
          Go to Upload & Videos
        </button>
      </div>
    );
  }

  const handleAnalyze = async () => {
    setBusyAi(true);
    setFeedback(null);
    try {
      await analyzeVideo(video.id, userNotes);
      setFeedback({ type: 'ok', text: 'Gemini AI analysis completed.' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Analysis failed',
      });
    } finally {
      setBusyAi(false);
    }
  };

  const handleGenerate = async (
    action: 'all' | 'title' | 'caption' | 'hashtags' | 'ideas' | 'improve_hook' | 'shorten'
  ) => {
    setBusyAi(true);
    setFeedback(null);
    try {
      await generateCaptions(video.id, { style, language, action });
      setFeedback({ type: 'ok', text: `Generated ${action.replace('_', ' ')} successfully.` });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Generation failed',
      });
    } finally {
      setBusyAi(false);
    }
  };

  const handlePublish = async () => {
    setBusyPub(true);
    setFeedback(null);
    try {
      await publishNow(video.id, video.selectedPlatforms);
      setFeedback({ type: 'ok', text: 'Published successfully!' });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Publishing failed',
      });
    } finally {
      setBusyPub(false);
    }
  };

  const togglePlatform = (p: SocialPlatform) => {
    const exists = video.selectedPlatforms.includes(p);
    const next = exists
      ? video.selectedPlatforms.filter((x) => x !== p)
      : [...video.selectedPlatforms, p];
    updateVideo(video.id, { selectedPlatforms: next });
  };

  const removeHashtag = (tag: string) => {
    if (!video.captions) return;
    updateVideo(video.id, {
      captions: {
        ...video.captions,
        selectedHashtags: video.captions.selectedHashtags.filter((t) => t !== tag),
      },
    });
  };

  const addHashtagGroup = (tags: string[]) => {
    if (!video.captions) return;
    const merged = Array.from(new Set([...video.captions.selectedHashtags, ...tags]));
    updateVideo(video.id, {
      captions: { ...video.captions, selectedHashtags: merged },
    });
  };

  const downloadCaptionsTxt = () => {
    if (!video.captions) return;
    const content = [
      `TITLE: ${video.captions.selectedTitle}`,
      '',
      '--- INSTAGRAM ---',
      video.captions.instagramHook,
      '',
      video.captions.instagramCaption,
      '',
      video.captions.instagramCta,
      '',
      video.captions.selectedHashtags.join(' '),
      '',
      '--- FACEBOOK ---',
      video.captions.facebookDescription,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.fileName}-captions.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Bar: Video Selector & Approval Controls */}
      <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={video.id}
            onChange={(e) => setSelectedVideoId(e.target.value)}
            className="input-dark max-w-xs"
          >
            {videos.map((v) => (
              <option key={v.id} value={v.id} className="bg-[#0b0d16]">
                {v.captions?.selectedTitle || v.fileName} ({v.status.replace(/_/g, ' ')})
              </option>
            ))}
          </select>
          <span className="rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold uppercase text-violet-300">
            {video.status.replace(/_/g, ' ')}
          </span>
          <span className="text-xs text-slate-400">
            Duration: {formatDuration(video.durationSec)} • {video.width}x{video.height}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => updateVideoStatus([video.id], 'draft')}
            className="btn-secondary text-xs"
          >
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button
            onClick={() => updateVideoStatus([video.id], 'rejected')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
          >
            <XCircle className="h-3.5 w-3.5" /> Reject
          </button>
          <button
            onClick={() => updateVideoStatus([video.id], 'approved')}
            className="btn-primary text-xs"
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Approve Video
          </button>
          <button
            onClick={() => void handlePublish()}
            disabled={busyPub || video.selectedPlatforms.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> {busyPub ? 'Publishing...' : 'Publish Now'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-3 text-xs ${
            feedback.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left Column: Video Preview & AI Analysis */}
        <div className="space-y-6 xl:col-span-5">
          <div className="glass-card overflow-hidden rounded-2xl p-4">
            <div className="aspect-[9/12] max-h-[420px] w-full overflow-hidden rounded-xl bg-black">
              {video.videoUrl ? (
                <video
                  src={video.videoUrl}
                  poster={video.thumbnailUrl || undefined}
                  controls
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  Video preview unavailable
                </div>
              )}
            </div>

            {/* Platform Selection */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
              <span className="text-xs font-semibold text-slate-300">Target Platforms:</span>
              <div className="flex items-center gap-3">
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0d16] px-3 py-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={video.selectedPlatforms.includes('instagram')}
                    onChange={() => togglePlatform('instagram')}
                    className="accent-pink-500"
                  />
                  <Instagram className="h-3.5 w-3.5 text-pink-400" /> Instagram
                </label>
                <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-800 bg-[#0b0d16] px-3 py-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={video.selectedPlatforms.includes('facebook')}
                    onChange={() => togglePlatform('facebook')}
                    className="accent-blue-500"
                  />
                  <Facebook className="h-3.5 w-3.5 text-blue-400" /> Facebook
                </label>
              </div>
            </div>
          </div>

          {/* Gemini Video Analysis Panel */}
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="h-4 w-4 text-violet-400" /> Gemini AI Video Analysis
              </h3>
              <button
                onClick={() => void handleAnalyze()}
                disabled={busyAi}
                className="btn-secondary py-1.5 text-xs"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${busyAi ? 'animate-spin' : ''}`} />
                {video.analysis ? 'Re-analyse' : 'Run Analysis'}
              </button>
            </div>

            <div className="mt-3">
              <input
                type="text"
                value={userNotes}
                onChange={(e) => setUserNotes(e.target.value)}
                placeholder="Optional creator context (e.g., product name, spoken topic)..."
                className="input-dark text-xs"
              />
            </div>

            {!video.analysis ? (
              <p className="mt-4 text-xs text-slate-400">
                Click "Run Analysis" to inspect video frames with Google Gemini and extract topic, category, tone, keywords, and social angles.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#0b0d16] p-2.5">
                    <span className="text-[10px] uppercase text-slate-500">Category</span>
                    <div className="font-semibold text-white">{video.analysis.category}</div>
                  </div>
                  <div className="rounded-xl bg-[#0b0d16] p-2.5">
                    <span className="text-[10px] uppercase text-slate-500">Topic</span>
                    <div className="font-semibold text-white">{video.analysis.topic}</div>
                  </div>
                  <div className="rounded-xl bg-[#0b0d16] p-2.5">
                    <span className="text-[10px] uppercase text-slate-500">Tone & Mood</span>
                    <div className="font-medium text-slate-200">{video.analysis.toneAndMood}</div>
                  </div>
                  <div className="rounded-xl bg-[#0b0d16] p-2.5">
                    <span className="text-[10px] uppercase text-slate-500">Language</span>
                    <div className="font-medium text-slate-200">{video.analysis.spokenLanguage}</div>
                  </div>
                </div>
                <div className="rounded-xl bg-[#0b0d16] p-3">
                  <span className="text-[10px] uppercase text-slate-500">Summary</span>
                  <p className="mt-1 text-slate-300">{video.analysis.summary}</p>
                </div>
                <div className="rounded-xl bg-[#0b0d16] p-3">
                  <span className="text-[10px] uppercase text-slate-500">Target Audience & Angle</span>
                  <p className="mt-1 text-slate-300">
                    {video.analysis.targetAudience} — {video.analysis.bestSocialAngle}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {video.analysis.keywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] text-violet-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
                {video.analysis.uncertainties.length > 0 && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-2.5 text-[11px] text-amber-300">
                    <strong>Uncertain / Not verifiable from frames:</strong>{' '}
                    {video.analysis.uncertainties.join('; ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: AI Content Generator & Editor */}
        <div className="space-y-6 xl:col-span-7">
          <div className="glass-card rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-white">
                AI Title, Caption & Hashtag Studio
              </h3>
              {video.captions && (
                <button onClick={downloadCaptionsTxt} className="btn-secondary py-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Download .txt
                </button>
              )}
            </div>

            {/* Style & Language Controls */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Content Style
                </label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as CaptionStyle)}
                  className="input-dark text-xs"
                >
                  {STYLES.map((s) => (
                    <option key={s.id} value={s.id} className="bg-[#0b0d16]">
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Language
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as CaptionLanguage)}
                  className="input-dark text-xs"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l} className="bg-[#0b0d16]">
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  onClick={() => void handleGenerate('all')}
                  disabled={busyAi || !video.analysis}
                  className="btn-primary w-full text-xs"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  {busyAi ? 'Generating...' : 'Generate All Content'}
                </button>
              </div>
            </div>

            {/* Regeneration Quick Buttons */}
            <div className="mt-3 flex flex-wrap gap-2">
              {[
                { id: 'title', label: 'Regenerate Title', icon: RefreshCw },
                { id: 'caption', label: 'Regenerate Caption', icon: RefreshCw },
                { id: 'hashtags', label: 'Regenerate Hashtags', icon: Hash },
                { id: 'ideas', label: 'Generate New Ideas', icon: Sparkles },
                { id: 'improve_hook', label: 'Improve Hook', icon: Wand2 },
                { id: 'shorten', label: 'Shorten Caption', icon: Scissors },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.id}
                    disabled={busyAi || !video.analysis}
                    onClick={() =>
                      void handleGenerate(
                        btn.id as
                          | 'title'
                          | 'caption'
                          | 'hashtags'
                          | 'ideas'
                          | 'improve_hook'
                          | 'shorten'
                      )
                    }
                    className="btn-secondary py-1.5 text-[11px]"
                  >
                    <Icon className="h-3 w-3 text-violet-400" />
                    {btn.label}
                  </button>
                );
              })}
            </div>

            {/* Generated Titles (5 options) */}
            <div className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Video Title (Pick from 5 AI options or edit manually)
                </label>
                {video.captions?.titles && video.captions.titles.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {video.captions.titles.map((t, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() =>
                          updateVideo(video.id, {
                            captions: { ...video.captions!, selectedTitle: t },
                          })
                        }
                        className={`rounded-lg border px-2.5 py-1 text-left text-[11px] transition ${
                          video.captions?.selectedTitle === t
                            ? 'border-violet-500 bg-violet-500/20 text-white'
                            : 'border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {i + 1}. {t}
                      </button>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  value={video.captions?.selectedTitle || ''}
                  onChange={(e) =>
                    updateVideo(video.id, {
                      captions: {
                        ...(video.captions || {
                          id: `cap_${Date.now()}`,
                          videoId: video.id,
                          style,
                          language,
                          titles: [],
                          selectedTitle: '',
                          instagramHook: '',
                          instagramCaption: '',
                          instagramCta: '',
                          facebookDescription: '',
                          hashtags: { broad: [], niche: [], topicSpecific: [] },
                          selectedHashtags: [],
                          generatedAt: new Date().toISOString(),
                        }),
                        selectedTitle: e.target.value,
                      },
                    })
                  }
                  placeholder="Enter or generate a video title..."
                  className="input-dark"
                />
              </div>

              {/* Instagram Caption */}
              <div className="rounded-xl border border-pink-500/20 bg-pink-500/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-pink-300">
                  <Instagram className="h-4 w-4" /> Instagram Reels Caption
                </div>
                <div className="space-y-2.5">
                  <input
                    type="text"
                    placeholder="Opening Hook..."
                    value={video.captions?.instagramHook || ''}
                    onChange={(e) =>
                      video.captions &&
                      updateVideo(video.id, {
                        captions: { ...video.captions, instagramHook: e.target.value },
                      })
                    }
                    className="input-dark text-xs"
                  />
                  <textarea
                    rows={3}
                    placeholder="Engaging Instagram description..."
                    value={video.captions?.instagramCaption || ''}
                    onChange={(e) =>
                      video.captions &&
                      updateVideo(video.id, {
                        captions: { ...video.captions, instagramCaption: e.target.value },
                      })
                    }
                    className="input-dark text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Call to action..."
                    value={video.captions?.instagramCta || ''}
                    onChange={(e) =>
                      video.captions &&
                      updateVideo(video.id, {
                        captions: { ...video.captions, instagramCta: e.target.value },
                      })
                    }
                    className="input-dark text-xs"
                  />
                </div>
              </div>

              {/* Facebook Description */}
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-blue-300">
                  <Facebook className="h-4 w-4" /> Facebook Video Description (Platform-Specific)
                </div>
                <textarea
                  rows={4}
                  placeholder="Separate Facebook-optimized description..."
                  value={video.captions?.facebookDescription || ''}
                  onChange={(e) =>
                    video.captions &&
                    updateVideo(video.id, {
                      captions: { ...video.captions, facebookDescription: e.target.value },
                    })
                  }
                  className="input-dark text-xs"
                />
              </div>

              {/* Hashtags */}
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">
                    Hashtags ({video.captions?.selectedHashtags.length || 0})
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {hashtagCollections.map((hc) => (
                      <button
                        key={hc.id}
                        type="button"
                        onClick={() => addHashtagGroup(hc.tags)}
                        className="rounded-lg border border-slate-800 bg-[#0b0d16] px-2 py-1 text-[10px] text-slate-300 hover:border-violet-500/40"
                      >
                        + {hc.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-800 bg-[#0b0d16] p-3">
                  {!video.captions || video.captions.selectedHashtags.length === 0 ? (
                    <span className="text-xs text-slate-500">No hashtags generated yet.</span>
                  ) : (
                    video.captions.selectedHashtags.map((tag) => (
                      <span
                        key={tag}
                        className="inline-flex items-center gap-1 rounded-full bg-violet-500/15 px-2.5 py-1 text-[11px] text-violet-200"
                      >
                        {tag}
                        <button
                          onClick={() => removeHashtag(tag)}
                          className="text-violet-400 hover:text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
