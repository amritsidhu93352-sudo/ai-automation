import React from 'react';
import {
  Film,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  UploadCloud,
  ArrowRight,
  Instagram,
  Facebook,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Dashboard: React.FC = () => {
  const { videos, scheduledPosts, accounts, setRoute, openVideoEditor, systemHealth } = useApp();

  const stats = [
    { label: 'Uploaded Videos', value: videos.length, icon: Film, color: 'text-violet-400' },
    {
      label: 'Needs Review',
      value: videos.filter((v) => v.status === 'ready_for_review' || v.status === 'unanalysed').length,
      icon: Sparkles,
      color: 'text-blue-400',
    },
    { label: 'Scheduled', value: scheduledPosts.length, icon: CalendarClock, color: 'text-indigo-400' },
    {
      label: 'Published',
      value: videos.filter((v) => v.status === 'published').length,
      icon: CheckCircle2,
      color: 'text-emerald-400',
    },
  ];

  const upcomingTargets = scheduledPosts
    .flatMap((post) =>
      post.targets.map((t) => ({
        postId: post.id,
        videoId: post.videoId,
        videoTitle: post.videoTitle,
        thumbnailUrl: post.thumbnailUrl,
        ...t,
      }))
    )
    .filter((t) => t.status === 'scheduled')
    .sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime())
    .slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Action Card */}
      <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl border-violet-500/20 bg-gradient-to-r from-violet-950/30 via-[#101322] to-blue-950/20 p-6 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-white">Welcome to ViralFlow AI</h2>
          <p className="mt-1 max-w-xl text-sm text-slate-300">
            Upload your videos, let Gemini AI write titles, captions, and hashtags, then schedule them to Instagram & Facebook in minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <button onClick={() => setRoute('videos')} className="btn-primary">
            <UploadCloud className="h-4 w-4" />
            Upload Videos
          </button>
          <button onClick={() => setRoute('schedule')} className="btn-secondary">
            Schedule Posts <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 4 Clean Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{s.label}</span>
                <Icon className={`h-4 w-4 ${s.color}`} />
              </div>
              <div className="mt-2 text-2xl font-bold text-white">{s.value}</div>
            </div>
          );
        })}
      </div>

      {/* Upcoming + Quick Status */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Upcoming Scheduled Posts</h3>
            <button
              onClick={() => setRoute('schedule')}
              className="text-xs font-medium text-violet-400 hover:text-violet-300"
            >
              Open Calendar
            </button>
          </div>
          {upcomingTargets.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-xs text-slate-400">
              No posts scheduled yet. Upload & approve videos, then schedule them in 1 click.
            </div>
          ) : (
            <div className="space-y-2.5">
              {upcomingTargets.map((item, idx) => (
                <div
                  key={`${item.postId}_${idx}`}
                  onClick={() => openVideoEditor(item.videoId)}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-3 hover:border-violet-500/40"
                >
                  <div className="flex items-center gap-3">
                    {item.platform === 'instagram' ? (
                      <Instagram className="h-4 w-4 text-pink-400" />
                    ) : (
                      <Facebook className="h-4 w-4 text-blue-400" />
                    )}
                    <div>
                      <div className="text-sm font-medium text-white">{item.videoTitle}</div>
                      <div className="text-xs text-slate-400">
                        {new Date(item.scheduledAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] text-violet-300">
                    {item.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card space-y-4 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">System & Accounts</h3>
          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-xl bg-[#0b0d16] p-3">
              <span className="text-slate-400">Google Gemini AI</span>
              <span className={systemHealth.geminiConfigured ? 'text-emerald-400' : 'text-amber-400'}>
                {systemHealth.geminiConfigured ? 'Connected' : 'Needs API Key'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#0b0d16] p-3">
              <span className="text-slate-400">Meta (IG & FB)</span>
              <span className={accounts.length > 0 ? 'text-emerald-400' : 'text-amber-400'}>
                {accounts.length > 0 ? `${accounts.length} Connected` : 'Not Connected'}
              </span>
            </div>
          </div>
          <button onClick={() => setRoute('settings')} className="btn-secondary w-full text-xs">
            Manage Accounts & API Keys
          </button>
        </div>
      </div>
    </div>
  );
};
