import React, { useState } from 'react';
import { BarChart3, Eye, Heart, MessageCircle, Share2, Users, AlertCircle } from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useApp } from '../context/AppContext';

export const Analytics: React.FC = () => {
  const { analytics, accounts, videos, setRoute } = useApp();
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');

  const hasConnectedMeta = accounts.some((a) => a.status === 'connected');
  const publishedVideos = videos.filter((v) => v.status === 'published');

  const metricCards = [
    { label: 'Views', value: analytics.length > 0 ? analytics.reduce((s, a) => s + (a.views || 0), 0) : null, icon: Eye },
    { label: 'Reach', value: analytics.length > 0 ? analytics.reduce((s, a) => s + (a.reach || 0), 0) : null, icon: Users },
    { label: 'Likes', value: analytics.length > 0 ? analytics.reduce((s, a) => s + (a.likes || 0), 0) : null, icon: Heart },
    { label: 'Comments', value: analytics.length > 0 ? analytics.reduce((s, a) => s + (a.comments || 0), 0) : null, icon: MessageCircle },
    { label: 'Shares', value: analytics.length > 0 ? analytics.reduce((s, a) => s + (a.shares || 0), 0) : null, icon: Share2 },
  ];

  // Build real pipeline activity chart from user's actual videos (not fake Meta metrics)
  const pipelineData = [
    { stage: 'Uploaded', count: videos.length },
    { stage: 'Analysed', count: videos.filter((v) => Boolean(v.analysis)).length },
    { stage: 'Approved', count: videos.filter((v) => v.status === 'approved').length },
    { stage: 'Scheduled', count: videos.filter((v) => v.status === 'scheduled').length },
    { stage: 'Published', count: publishedVideos.length },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <div>
          <h2 className="text-base font-semibold text-white">Performance Analytics</h2>
          <p className="text-xs text-slate-400">
            Live metrics are fetched exclusively from official Meta Graph Insights APIs. Unavailable metrics are shown as "Unavailable" (never fabricated).
          </p>
        </div>
        <div className="flex rounded-xl border border-slate-800 bg-[#0b0d16] p-1 text-xs">
          {(['7d', '30d', '90d'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-lg px-3 py-1 uppercase transition ${
                range === r ? 'bg-violet-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Last {r}
            </button>
          ))}
        </div>
      </div>

      {!hasConnectedMeta && (
        <div className="glass-card flex flex-col justify-between gap-3 rounded-2xl border-amber-500/30 bg-amber-500/5 p-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Connect an Instagram Professional account or Facebook Page to retrieve live Meta Insights.
            </span>
          </div>
          <button onClick={() => setRoute('settings')} className="btn-secondary text-xs">
            Connect Meta Account
          </button>
        </div>
      )}

      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {metricCards.map((m) => {
          const Icon = m.icon;
          return (
            <div key={m.label} className="glass-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{m.label}</span>
                <Icon className="h-4 w-4 text-violet-400" />
              </div>
              <div className="mt-3 text-xl font-bold text-white">
                {m.value === null ? (
                  <span className="text-xs font-medium text-slate-500">Unavailable (API not connected)</span>
                ) : (
                  m.value.toLocaleString()
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Workspace Pipeline Chart */}
      <div className="glass-card rounded-2xl p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-white">
          <BarChart3 className="h-4 w-4 text-blue-400" />
          Content Pipeline Funnel (Real Workspace Data)
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={pipelineData}>
              <defs>
                <linearGradient id="vfGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e2438" />
              <XAxis dataKey="stage" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0e111d',
                  border: '1px solid #334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#8b5cf6"
                strokeWidth={2}
                fillOpacity={1}
                fill="url(#vfGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
