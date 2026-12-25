import React, { useState } from 'react';
import {
  CalendarPlus,
  Clock,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  Instagram,
  Facebook,
  CheckSquare,
  Square,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SocialPlatform } from '../types';

const WEEKDAYS = [
  { id: 0, label: 'Sun' },
  { id: 1, label: 'Mon' },
  { id: 2, label: 'Tue' },
  { id: 3, label: 'Wed' },
  { id: 4, label: 'Thu' },
  { id: 5, label: 'Fri' },
  { id: 6, label: 'Sat' },
];

export const SmartScheduler: React.FC = () => {
  const {
    videos,
    scheduledPosts,
    settings,
    schedulePresets,
    scheduleBatch,
    cancelScheduledPost,
    togglePausePost,
    undoLastScheduleChange,
    canUndoSchedule,
    updateSettings,
  } = useApp();

  const eligibleVideos = videos.filter(
    (v) => v.status === 'approved' || v.status === 'ready_for_review' || v.status === 'draft'
  );

  const [selectedVideoIds, setSelectedVideoIds] = useState<string[]>([]);
  const [platforms, setPlatforms] = useState<SocialPlatform[]>(settings.defaultPlatforms);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [times, setTimes] = useState<string[]>(settings.defaultScheduleTimes);
  const [weekdays, setWeekdays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [newTime, setNewTime] = useState('18:00');

  const toggleVideo = (id: string) => {
    setSelectedVideoIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const togglePlatform = (p: SocialPlatform) => {
    setPlatforms((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));
  };

  const toggleWeekday = (day: number) => {
    setWeekdays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
  };

  const handleSchedule = () => {
    if (selectedVideoIds.length === 0 || platforms.length === 0 || times.length === 0) return;
    scheduleBatch({
      videoIds: selectedVideoIds,
      platforms,
      startDate,
      times,
      weekdays,
      timezone: settings.timezone,
    });
    setSelectedVideoIds([]);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Engine Controls */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div>
          <h2 className="text-base font-semibold text-white">Smart Batch Scheduling Engine</h2>
          <p className="text-xs text-slate-400">
            Timezone: <span className="text-violet-300">{settings.timezone}</span> • Backend Cron runs every 5 minutes on Vercel
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canUndoSchedule && (
            <button onClick={undoLastScheduleChange} className="btn-secondary text-xs">
              <RotateCcw className="h-3.5 w-3.5" /> Undo Schedule
            </button>
          )}
          <button
            onClick={() => updateSettings({ schedulingPaused: !settings.schedulingPaused })}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
              settings.schedulingPaused
                ? 'bg-emerald-600 text-white'
                : 'border border-amber-500/40 bg-amber-500/10 text-amber-300'
            }`}
          >
            {settings.schedulingPaused ? (
              <>
                <Play className="h-3.5 w-3.5" /> Resume All Scheduling
              </>
            ) : (
              <>
                <Pause className="h-3.5 w-3.5" /> Pause Scheduling
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Video Selection */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">
              1. Select Videos ({selectedVideoIds.length} selected)
            </h3>
            <button
              onClick={() =>
                setSelectedVideoIds(
                  selectedVideoIds.length === eligibleVideos.length
                    ? []
                    : eligibleVideos.map((v) => v.id)
                )
              }
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              {selectedVideoIds.length === eligibleVideos.length ? 'Clear' : 'Select All'}
            </button>
          </div>
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {eligibleVideos.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No approved or draft videos available. Upload and approve videos first.
              </p>
            ) : (
              eligibleVideos.map((v) => {
                const checked = selectedVideoIds.includes(v.id);
                return (
                  <div
                    key={v.id}
                    onClick={() => toggleVideo(v.id)}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition ${
                      checked
                        ? 'border-violet-500 bg-violet-500/15'
                        : 'border-slate-800 bg-[#0b0d16] hover:border-slate-700'
                    }`}
                  >
                    {checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-violet-400" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-500" />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-medium text-white">
                        {v.captions?.selectedTitle || v.fileName}
                      </div>
                      <div className="text-[10px] uppercase text-slate-400">
                        {v.status.replace(/_/g, ' ')}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Slot Configuration */}
        <div className="glass-card space-y-5 rounded-2xl p-5 lg:col-span-7">
          <h3 className="text-sm font-semibold text-white">2. Configure Posting Slots & Frequency</h3>

          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            {schedulePresets.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setTimes(p.times);
                  setWeekdays(p.weekdays);
                }}
                className="rounded-xl border border-slate-800 bg-[#0b0d16] px-3 py-1.5 text-xs text-slate-300 hover:border-violet-500/40"
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="input-dark"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">Platforms</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => togglePlatform('instagram')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium ${
                    platforms.includes('instagram')
                      ? 'border-pink-500/50 bg-pink-500/15 text-pink-200'
                      : 'border-slate-800 bg-[#0b0d16] text-slate-400'
                  }`}
                >
                  <Instagram className="h-3.5 w-3.5" /> Instagram
                </button>
                <button
                  type="button"
                  onClick={() => togglePlatform('facebook')}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-medium ${
                    platforms.includes('facebook')
                      ? 'border-blue-500/50 bg-blue-500/15 text-blue-200'
                      : 'border-slate-800 bg-[#0b0d16] text-slate-400'
                  }`}
                >
                  <Facebook className="h-3.5 w-3.5" /> Facebook
                </button>
              </div>
            </div>
          </div>

          {/* Daily Posting Times */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Daily Posting Times ({times.length} posts/day)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {times.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-violet-200"
                >
                  <Clock className="h-3 w-3" /> {t}
                  <button
                    onClick={() => setTimes((prev) => prev.filter((x) => x !== t))}
                    className="ml-1 text-violet-400 hover:text-white"
                  >
                    ×
                  </button>
                </span>
              ))}
              <div className="flex items-center gap-1">
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="input-dark w-32 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!times.includes(newTime)) setTimes((prev) => [...prev, newTime]);
                  }}
                  className="btn-secondary py-1.5 text-xs"
                >
                  + Add Slot
                </button>
              </div>
            </div>
          </div>

          {/* Weekdays */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">Active Weekdays</label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((w) => {
                const active = weekdays.includes(w.id);
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => toggleWeekday(w.id)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'border border-slate-800 bg-[#0b0d16] text-slate-400'
                    }`}
                  >
                    {w.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            onClick={handleSchedule}
            disabled={selectedVideoIds.length === 0 || platforms.length === 0 || times.length === 0}
            className="btn-primary w-full"
          >
            <CalendarPlus className="h-4 w-4" />
            Start Scheduling ({selectedVideoIds.length} Videos)
          </button>
        </div>
      </div>

      {/* Active Queue */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="mb-4 text-sm font-semibold text-white">
          Scheduled Publishing Queue ({scheduledPosts.length})
        </h3>
        {scheduledPosts.length === 0 ? (
          <p className="text-xs text-slate-500">No posts in the queue yet.</p>
        ) : (
          <div className="space-y-2.5">
            {scheduledPosts.map((post) => (
              <div
                key={post.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-[#0b0d16] p-3 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="text-sm font-medium text-white">{post.videoTitle}</div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-400">
                    {post.targets.map((t) => (
                      <span key={t.platform} className="inline-flex items-center gap-1 capitalize">
                        {t.platform}: {new Date(t.scheduledAt).toLocaleString()} ({t.status})
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => togglePausePost(post.id)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    {post.paused ? 'Resume' : 'Pause'}
                  </button>
                  <button
                    onClick={() => cancelScheduledPost(post.id)}
                    className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                    title="Cancel scheduled post"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
