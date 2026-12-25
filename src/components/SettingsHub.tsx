import React, { useState } from 'react';
import { SocialAccounts } from './SocialAccounts';
import { Analytics } from './Analytics';
import { Settings } from './Settings';

export const SettingsHub: React.FC = () => {
  const [tab, setTab] = useState<'accounts' | 'analytics' | 'preferences'>('accounts');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center gap-2">
        <button
          onClick={() => setTab('accounts')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'accounts'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
          }`}
        >
          Instagram & Facebook Accounts
        </button>
        <button
          onClick={() => setTab('analytics')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'analytics'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
          }`}
        >
          Analytics
        </button>
        <button
          onClick={() => setTab('preferences')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
            tab === 'preferences'
              ? 'bg-violet-600 text-white'
              : 'border border-slate-800 bg-[#0b0d16] text-slate-400 hover:text-white'
          }`}
        >
          AI & App Settings
        </button>
      </div>

      {tab === 'accounts' && <SocialAccounts />}
      {tab === 'analytics' && <Analytics />}
      {tab === 'preferences' && <Settings />}
    </div>
  );
};
