import React from 'react';
import {
  Film,
  Sparkles,
  CalendarClock,
  CheckCircle2,
  AlertOctagon,
  Clock,
  UploadCloud,
  Link2,
  Wand2,
  CalendarPlus,
  Share2,
  Instagram,
  Facebook,
  ArrowUpRight,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Dashboard: React.FC = () => {
  const { videos, scheduledPosts, activityLogs, accounts, setRoute, openVideoEditor, systemHealth } =
    useApp();

  const stats = [
    {
      label: 'Total Videos Uploaded',
      value: videos.length,
      icon: Film,
      color: 'from-violet-500/20 to-indigo-500/10 text-violet-400',
    },
    {
      label: 'Videos Analysed',
      value: videos.filter((v) => Boolean(v.analysis)).length,
      icon: Sparkles,
      color: 'from-blue-500/20 to-cyan-500/10 text-blue-400',
    },
    {
      label: 'Scheduled Posts',
      value: scheduledPosts.length,
      icon: CalendarClock,
      color: 'from-indigo-500/20 to-purple-500/10 text-indigo-400',
    },
    {
      label: 'Published Posts',
      value: videos.filter((v) => v.status === 'published').length,
      icon: CheckCircle2,
      color: 'from-emerald-500/20 to-teal-500/10 text-emerald-400',
    },
    {
      label: 'Failed Posts',
      value: videos.filter((v) => v.status === 'failed').length,
      icon: AlertOctagon,
      color: 'from-rose-500/20 to-orange-500/10 text-rose-400',
    },
    {
      label: 'Pending Approvals',
      value: videos.filter((v) => v.status === 'ready_for_review').length,
      icon: Clock,
      color: 'from-amber-500/20 to-yellow-500/10 text-amber-400',
    },
  ];

  const quickActions = [
    {
      label: 'Upload Videos',
      desc: 'Drag & drop up to 50 videos',
      icon: UploadCloud,
      onClick: () => setRoute('upload'),
    },
    {
      label: 'Import Videos',
      desc: 'Authorized direct URLs',
      icon: Link2,
      onClick: () => setRoute('upload'),
    },
    {
      label: 'Generate Captions',
      desc: 'AI titles, hooks & tags',
      icon: Wand2,
      onClick: () => setRoute('editor'),
    },
    {
      label: 'Schedule Posts',
      desc: 'Batch auto-slot calendar',
      icon: CalendarPlus,
      onClick: () => setRoute('scheduler'),
    },
    {
      label: 'Connect Accounts',
      desc: 'Instagram & Facebook OAuth',
      icon: Share2,
      onClick: () => setRoute('accounts'),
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
    .slice(0, 6);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Configuration Banner if Gemini or Meta is not configured */}
      {(!systemHealth.geminiConfigured || !systemHealth.metaConfigured) && (
        <div className="glass-card flex flex-col justify-between gap-4 rounded-2xl border-amber-500/25 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
          <div>
            <div className="text-sm font-semibold text-amber-300">
              Backend API Configuration Required for Live AI & Meta Publishing
            </div>
            <p className="mt-1 text-xs text-slate-300">
              {!systemHealth.geminiConfigured && 'GEMINI_API_KEY is missing. '}
              {!systemHealth.metaConfigured && 'META_APP_ID / META_APP_SECRET are missing. '}
              Add these in Vercel Environment Variables (or `.env.local`) to enable live Gemini analysis and official Meta publishing.
            </p>
          </div>
          <button onClick={() => setRoute('settings')} className="btn-secondary shrink-0 text-xs">
            View Setup Guide
          </button>
        </div>
      )}

      {/* Top Statistics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{s.label}</span>
                <div className={`rounded-xl bg-gradient-to-br p-2 ${s.color}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3 text-2xl font-bold tracking-tight text-white">{s.value}</div>
            </div>
          );
        })}
      </div>

      {/* A. Quick Actions */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.label}
                onClick={qa.onClick}
                className="glass-card group flex items-center gap-3 rounded-2xl p-4 text-left transition hover:border-violet-500/40"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400 transition group-hover:bg-violet-500/25">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between text-sm font-semibold text-white">
                    <span className="truncate">{qa.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-violet-400" />
                  </div>
                  <div className="truncate text-xs text-slate-400">{qa.desc}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Upcoming Posts, Recent Activity, Account Overview */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* B. Upcoming Posts */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Upcoming Scheduled Posts</h2>
            <button
              onClick={() => setRoute('calendar')}
              className="text-xs font-medium text-violet-400 hover:text-violet-300"
            >
              Open Calendar
            </button>
          </div>
          {upcomingTargets.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 py-10 text-center">
              <CalendarClock className="h-8 w-8 text-slate-600" />
              <p className="mt-2 text-sm text-slate-400">No upcoming posts scheduled.</p>
              <button onClick={() => setRoute('scheduler')} className="btn-secondary mt-3 text-xs">
                Schedule Approved Videos
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingTargets.map((item, idx) => {
                const dt = new Date(item.scheduledAt);
                return (
                  <div
                    key={`${item.postId}_${item.platform}_${idx}`}
                    onClick={() => openVideoEditor(item.videoId)}
                    className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-800/80 bg-[#0b0d16] p-3 transition hover:border-violet-500/40"
                  >
                    {item.thumbnailUrl ? (
                      <img
                        src={item.thumbnailUrl}
                        alt={item.videoTitle}
                        className="h-12 w-12 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-800">
                        <Film className="h-5 w-5 text-slate-500" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-white">
                        {item.videoTitle}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1 capitalize">
                          {item.platform === 'instagram' ? (
                            <Instagram className="h-3.5 w-3.5 text-pink-400" />
                          ) : (
                            <Facebook className="h-3.5 w-3.5 text-blue-400" />
                          )}
                          {item.platform}
                        </span>
                        <span>•</span>
                        <span>{dt.toLocaleDateString()}</span>
                        <span>{dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                    <span className="rounded-full bg-indigo-500/15 px-2.5 py-1 text-[11px] font-medium capitalize text-indigo-300">
                      {item.status}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* D. Account Overview + C. Recent Activity */}
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">Account Overview</h2>
              <button
                onClick={() => setRoute('accounts')}
                className="text-xs font-medium text-violet-400 hover:text-violet-300"
              >
                Manage
              </button>
            </div>
            {accounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-800 p-4 text-center">
                <p className="text-xs text-slate-400">
                  No Instagram or Facebook accounts connected yet.
                </p>
                <button onClick={() => setRoute('accounts')} className="btn-primary mt-3 text-xs">
                  Connect Meta Accounts
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-[#0b0d16] p-3"
                  >
                    <div className="flex items-center gap-2.5">
                      {acc.platform === 'instagram' ? (
                        <Instagram className="h-4 w-4 text-pink-400" />
                      ) : (
                        <Facebook className="h-4 w-4 text-blue-400" />
                      )}
                      <div>
                        <div className="text-xs font-semibold text-white">{acc.accountName}</div>
                        <div className="text-[11px] text-slate-400">@{acc.username}</div>
                      </div>
                    </div>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                      {acc.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* C. Recent Activity */}
          <div className="glass-card rounded-2xl p-5">
            <h2 className="mb-3 text-base font-semibold text-white">Recent Activity</h2>
            {activityLogs.length === 0 ? (
              <p className="text-xs text-slate-500">
                Upload videos or run AI analysis to see live activity logs.
              </p>
            ) : (
              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {activityLogs.slice(0, 10).map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-slate-800/60 bg-[#0b0d16] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-200">{log.title}</span>
                      <span className="text-[10px] text-slate-500">
                        {new Date(log.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{log.description}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
