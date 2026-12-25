import React, { useState } from 'react';
import {
  Instagram,
  Facebook,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const SocialAccounts: React.FC = () => {
  const { accounts, systemHealth, connectMetaAccount, disconnectAccount } = useApp();
  const [error, setError] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);

  const handleConnect = async () => {
    setError(null);
    setConnecting(true);
    try {
      await connectMetaAccount();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start Meta OAuth');
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="glass-card rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-semibold text-white">Official Meta Graph API Integration</h2>
            <p className="mt-1 text-xs text-slate-400">
              Connect eligible Instagram Professional (Business/Creator) accounts and Facebook Pages via official Meta OAuth 2.0. Tokens are encrypted server-side and never exposed to the browser.
            </p>
          </div>
          <button onClick={() => void handleConnect()} disabled={connecting} className="btn-primary shrink-0">
            <ExternalLink className="h-4 w-4" />
            {connecting ? 'Redirecting...' : 'Connect Instagram & Facebook'}
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}

        {!systemHealth.metaConfigured && (
          <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-semibold text-amber-300">
              <AlertTriangle className="h-4 w-4" />
              Meta App Configuration Required
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-slate-300">
              <li>Create a Meta Developer App with Facebook Login for Business & Instagram Graph API.</li>
              <li>
                Add <code className="font-mono text-violet-300">META_APP_ID</code>,{' '}
                <code className="font-mono text-violet-300">META_APP_SECRET</code>, and{' '}
                <code className="font-mono text-violet-300">META_REDIRECT_URI</code> to Vercel Environment Variables.
              </li>
              <li>
                Required permissions: <code className="font-mono">pages_show_list</code>,{' '}
                <code className="font-mono">pages_manage_posts</code>,{' '}
                <code className="font-mono">instagram_basic</code>,{' '}
                <code className="font-mono">instagram_content_publish</code>.
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Connected Accounts List */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="mb-4 text-base font-semibold text-white">
          Connected Accounts ({accounts.length})
        </h3>
        {accounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 py-10 text-center text-xs text-slate-500">
            No accounts connected. Click "Connect Instagram & Facebook" above once Meta OAuth credentials are configured.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-[#0b0d16] p-4"
              >
                <div className="flex items-center gap-3">
                  {acc.platform === 'instagram' ? (
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-500/15 text-pink-400">
                      <Instagram className="h-5 w-5" />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                      <Facebook className="h-5 w-5" />
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-white">{acc.accountName}</div>
                    <div className="text-xs text-slate-400">
                      @{acc.username} • {acc.accountType}
                    </div>
                    <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> {acc.status}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => disconnectAccount(acc.id)}
                  className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                  title="Disconnect account"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex items-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          Access tokens are encrypted with AES-256-GCM on the server and never stored in browser localStorage.
        </div>
      </div>
    </div>
  );
};
