import React, { useState } from 'react';
import { SmartScheduler } from './SmartScheduler';
import { ContentCalendar } from './ContentCalendar';

export const ScheduleCalendar: React.FC = () => {
  const [tab, setTab] = useState<'schedule' | 'calendar'>('schedule');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setTab('schedule')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'schedule'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
          }`}
        >
          Auto-Schedule Videos
        </button>
        <button
          onClick={() => setTab('calendar')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'calendar'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
          }`}
        >
          Visual Calendar
        </button>
      </div>

      {tab === 'schedule' ? <SmartScheduler /> : <ContentCalendar />}
    </div>
  );
};
