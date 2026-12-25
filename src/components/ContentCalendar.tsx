import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Instagram,
  Facebook,
  Calendar as CalendarIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { SocialPlatform } from '../types';

export const ContentCalendar: React.FC = () => {
  const { scheduledPosts, openVideoEditor, reschedulePost } = useApp();

  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const [platformFilter, setPlatformFilter] = useState<'all' | SocialPlatform>('all');
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [dragItem, setDragItem] = useState<{ postId: string; platform: SocialPlatform } | null>(
    null
  );

  const events = useMemo(() => {
    return scheduledPosts.flatMap((post) =>
      post.targets
        .filter((t) => (platformFilter === 'all' ? true : t.platform === platformFilter))
        .map((t) => ({
          postId: post.id,
          videoId: post.videoId,
          title: t.title || post.videoTitle,
          platform: t.platform,
          scheduledAt: t.scheduledAt,
          status: t.status,
          paused: post.paused,
        }))
    );
  }, [scheduledPosts, platformFilter]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthCells = useMemo(() => {
    const cells: Array<Date | null> = [];
    for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [year, month, firstDayOfMonth, daysInMonth]);

  const handleDropOnDate = (targetDate: Date) => {
    if (!dragItem) return;
    const existing = events.find(
      (e) => e.postId === dragItem.postId && e.platform === dragItem.platform
    );
    const prevTime = existing ? new Date(existing.scheduledAt) : new Date();
    const updated = new Date(targetDate);
    updated.setHours(prevTime.getHours(), prevTime.getMinutes(), 0, 0);
    reschedulePost(dragItem.postId, dragItem.platform, updated.toISOString());
    setDragItem(null);
  };

  const navigate = (dir: -1 | 1) => {
    const d = new Date(currentDate);
    if (view === 'month') d.setMonth(d.getMonth() + dir);
    else if (view === 'week') d.setDate(d.getDate() + dir * 7);
    else d.setDate(d.getDate() + dir);
    setCurrentDate(d);
  };

  const dayEvents = (date: Date) =>
    events.filter((e) => {
      const ed = new Date(e.scheduledAt);
      return (
        ed.getFullYear() === date.getFullYear() &&
        ed.getMonth() === date.getMonth() &&
        ed.getDate() === date.getDate()
      );
    });

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Toolbar */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-secondary p-2">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <h2 className="min-w-[160px] text-center text-sm font-semibold text-white">
            {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h2>
          <button onClick={() => navigate(1)} className="btn-secondary p-2">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button onClick={() => setCurrentDate(new Date())} className="btn-secondary py-1.5 text-xs">
            Today
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as 'all' | SocialPlatform)}
            className="input-dark w-36 py-1.5 text-xs"
          >
            <option value="all" className="bg-[#0b0d16]">All Platforms</option>
            <option value="instagram" className="bg-[#0b0d16]">Instagram</option>
            <option value="facebook" className="bg-[#0b0d16]">Facebook</option>
          </select>

          <div className="flex rounded-xl border border-slate-800 bg-[#0b0d16] p-1 text-xs">
            {(['month', 'week', 'day'] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1 capitalize transition ${
                  view === v ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Month View */}
      {view === 'month' && (
        <div className="glass-card overflow-hidden rounded-2xl">
          <div className="grid grid-cols-7 border-b border-slate-800 bg-[#0b0d16] text-center text-[11px] font-semibold uppercase text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-2.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {monthCells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty_${idx}`} className="min-h-[110px] border-b border-r border-slate-800/60 bg-[#07080d]/50" />;
              }
              const list = dayEvents(cell);
              const isToday = cell.toDateString() === new Date().toDateString();
              return (
                <div
                  key={cell.toISOString()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropOnDate(cell)}
                  className="min-h-[110px] border-b border-r border-slate-800/60 p-2 transition hover:bg-slate-900/30"
                >
                  <div
                    className={`mb-1.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                      isToday ? 'bg-violet-600 text-white' : 'text-slate-400'
                    }`}
                  >
                    {cell.getDate()}
                  </div>
                  <div className="space-y-1">
                    {list.map((ev, i) => (
                      <div
                        key={`${ev.postId}_${ev.platform}_${i}`}
                        draggable
                        onDragStart={() =>
                          setDragItem({ postId: ev.postId, platform: ev.platform })
                        }
                        onClick={() => openVideoEditor(ev.videoId)}
                        className={`flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium ${
                          ev.status === 'published'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : ev.status === 'failed'
                              ? 'bg-rose-500/15 text-rose-300'
                              : 'bg-violet-500/15 text-violet-200'
                        }`}
                      >
                        {ev.platform === 'instagram' ? (
                          <Instagram className="h-3 w-3 shrink-0 text-pink-400" />
                        ) : (
                          <Facebook className="h-3 w-3 shrink-0 text-blue-400" />
                        )}
                        <span className="truncate">{ev.title}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week / Day List View */}
      {view !== 'month' && (
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <CalendarIcon className="h-4 w-4 text-violet-400" />
            {view === 'day'
              ? `Schedule for ${currentDate.toDateString()}`
              : `Week of ${currentDate.toDateString()}`}
          </div>
          {events.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">No scheduled posts in this view.</p>
          ) : (
            <div className="space-y-2.5">
              {events
                .filter((e) =>
                  view === 'day'
                    ? new Date(e.scheduledAt).toDateString() === currentDate.toDateString()
                    : true
                )
                .map((ev, i) => (
                  <div
                    key={`${ev.postId}_${i}`}
                    onClick={() => openVideoEditor(ev.videoId)}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-3 hover:border-violet-500/40"
                  >
                    <div className="flex items-center gap-3">
                      {ev.platform === 'instagram' ? (
                        <Instagram className="h-4 w-4 text-pink-400" />
                      ) : (
                        <Facebook className="h-4 w-4 text-blue-400" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-white">{ev.title}</div>
                        <div className="text-xs text-slate-400">
                          {new Date(ev.scheduledAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <span className="rounded-full bg-violet-500/15 px-2.5 py-0.5 text-[11px] capitalize text-violet-300">
                      {ev.status}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
