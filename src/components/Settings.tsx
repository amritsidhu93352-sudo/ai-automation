import React, { useState } from 'react';
import { Save, CheckCircle2, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { CaptionLanguage, CaptionStyle } from '../types';

export const Settings: React.FC = () => {
  const {
    settings,
    updateSettings,
    systemHealth,
    refreshHealth,
    hashtagCollections,
    addHashtagCollection,
    deleteHashtagCollection,
  } = useApp();

  const [savedToast, setSavedToast] = useState(false);
  const [newColName, setNewColName] = useState('');
  const [newColTags, setNewColTags] = useState('');

  const handleSave = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2500);
  };

  const handleAddCollection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim() || !newColTags.trim()) return;
    const tags = newColTags
      .split(/[\s,]+/)
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));
    addHashtagCollection({ name: newColName.trim(), category: 'Custom', tags });
    setNewColName('');
    setNewColTags('');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Server & Environment Status */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-white">System & Environment Health</h2>
          <button onClick={() => void refreshHealth()} className="btn-secondary py-1.5 text-xs">
            Re-check APIs
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: 'Google Gemini API', ok: systemHealth.geminiConfigured, env: 'GEMINI_API_KEY' },
            { label: 'Meta Graph OAuth', ok: systemHealth.metaConfigured, env: 'META_APP_ID / SECRET' },
            { label: 'Firebase Client', ok: systemHealth.firebaseClientConfigured, env: 'VITE_FIREBASE_*' },
            { label: 'Backend Cron Auth', ok: systemHealth.cronConfigured, env: 'CRON_SECRET' },
          ].map((item) => (
            <div key={item.label} className="rounded-xl border border-slate-800 bg-[#0b0d16] p-3 text-xs">
              <div className="flex items-center justify-between font-semibold text-white">
                <span>{item.label}</span>
                {item.ok ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-amber-400" />
                )}
              </div>
              <div className="mt-1 font-mono text-[10px] text-slate-400">{item.env}</div>
            </div>
          ))}
        </div>
      </div>

      {/* General & AI Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="glass-card space-y-4 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">General & Publishing Settings</h3>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Application Name</label>
            <input
              type="text"
              value={settings.appName}
              onChange={(e) => updateSettings({ appName: e.target.value })}
              className="input-dark"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Default Timezone</label>
            <select
              value={settings.timezone}
              onChange={(e) => updateSettings({ timezone: e.target.value })}
              className="input-dark"
            >
              <option value="Asia/Kolkata" className="bg-[#0b0d16]">Asia/Kolkata (IST)</option>
              <option value="UTC" className="bg-[#0b0d16]">UTC</option>
              <option value="America/New_York" className="bg-[#0b0d16]">America/New_York (EST)</option>
              <option value="Europe/London" className="bg-[#0b0d16]">Europe/London (GMT)</option>
            </select>
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-3 text-xs">
            <span>Require manual approval before publishing</span>
            <input
              type="checkbox"
              checked={settings.requireApprovalBeforePublish}
              onChange={(e) => updateSettings({ requireApprovalBeforePublish: e.target.checked })}
              className="accent-violet-500"
            />
          </div>
          <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-3 text-xs">
            <span>Automatic backend publishing enabled</span>
            <input
              type="checkbox"
              checked={settings.autoPublishEnabled}
              onChange={(e) => updateSettings({ autoPublishEnabled: e.target.checked })}
              className="accent-violet-500"
            />
          </div>
        </div>

        <div className="glass-card space-y-4 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-white">AI & Upload Preferences</h3>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Gemini Model</label>
            <select
              value={settings.geminiModel}
              onChange={(e) => updateSettings({ geminiModel: e.target.value })}
              className="input-dark"
            >
              <option value="gemini-2.5-flash" className="bg-[#0b0d16]">gemini-2.5-flash (Recommended)</option>
              <option value="gemini-2.5-pro" className="bg-[#0b0d16]">gemini-2.5-pro</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-slate-400">Default Language</label>
              <select
                value={settings.defaultLanguage}
                onChange={(e) => updateSettings({ defaultLanguage: e.target.value as CaptionLanguage })}
                className="input-dark"
              >
                <option value="English" className="bg-[#0b0d16]">English</option>
                <option value="Hindi" className="bg-[#0b0d16]">Hindi</option>
                <option value="Hinglish" className="bg-[#0b0d16]">Hinglish</option>
                <option value="Punjabi" className="bg-[#0b0d16]">Punjabi</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">Default Style</label>
              <select
                value={settings.defaultCaptionStyle}
                onChange={(e) => updateSettings({ defaultCaptionStyle: e.target.value as CaptionStyle })}
                className="input-dark"
              >
                <option value="viral_hook" className="bg-[#0b0d16]">Viral Hook</option>
                <option value="educational" className="bg-[#0b0d16]">Educational</option>
                <option value="professional" className="bg-[#0b0d16]">Professional</option>
                <option value="entertaining" className="bg-[#0b0d16]">Entertaining</option>
                <option value="storytelling" className="bg-[#0b0d16]">Storytelling</option>
                <option value="minimal" className="bg-[#0b0d16]">Minimal</option>
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">Max Batch Size (up to 50)</label>
            <input
              type="number"
              min={1}
              max={50}
              value={settings.maxBatchSize}
              onChange={(e) => updateSettings({ maxBatchSize: Math.min(50, Math.max(1, Number(e.target.value))) })}
              className="input-dark"
            />
          </div>
          <button onClick={handleSave} className="btn-primary w-full text-xs">
            <Save className="h-4 w-4" /> {savedToast ? 'Settings Saved!' : 'Save Preferences'}
          </button>
        </div>
      </div>

      {/* Custom Hashtag Collections */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="mb-3 text-sm font-semibold text-white">Custom Hashtag Collections</h3>
        <form onSubmit={handleAddCollection} className="mb-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            placeholder="Collection name (e.g. Fitness Reels)"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            className="input-dark sm:w-56"
          />
          <input
            type="text"
            placeholder="#fitness #workout #reels"
            value={newColTags}
            onChange={(e) => setNewColTags(e.target.value)}
            className="input-dark flex-1"
          />
          <button type="submit" className="btn-secondary shrink-0 text-xs">
            <Plus className="h-3.5 w-3.5" /> Add Collection
          </button>
        </form>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {hashtagCollections.map((hc) => (
            <div
              key={hc.id}
              className="flex items-start justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-3"
            >
              <div>
                <div className="text-xs font-semibold text-white">{hc.name}</div>
                <div className="mt-1 text-[11px] text-violet-300">{hc.tags.join(' ')}</div>
              </div>
              <button
                onClick={() => deleteHashtagCollection(hc.id)}
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
