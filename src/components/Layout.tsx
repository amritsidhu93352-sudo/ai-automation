import React, { useState } from 'react';
import {
  LayoutDashboard,
  UploadCloud,
  Film,
  Sparkles,
  Clock,
  CalendarDays,
  BarChart3,
  Share2,
  Settings,
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  X,
  Zap,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { AppRoute } from '../types';

const NAV_ITEMS: Array<{ id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'upload', label: 'Bulk Upload', icon: UploadCloud },
  { id: 'library', label: 'Video Library', icon: Film },
  { id: 'editor', label: 'AI Studio & Editor', icon: Sparkles },
  { id: 'scheduler', label: 'Smart Scheduler', icon: Clock },
  { id: 'calendar', label: 'Content Calendar', icon: CalendarDays },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'accounts', label: 'Social Accounts', icon: Share2 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode; onOpenAuth: () => void }> = ({
  children,
  onOpenAuth,
}) => {
  const {
    route,
    setRoute,
    notifications,
    markAllNotificationsRead,
    systemHealth,
    user,
    signOut,
    videos,
  } = useApp();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const pendingReviewCount = videos.filter((v) => v.status === 'ready_for_review').length;

  const NavContent = () => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
        <button
          onClick={() => setRoute('dashboard')}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 via-indigo-500 to-blue-500 shadow-lg shadow-violet-600/30">
            <Zap className="h-5 w-5 text-white" />
          </div>
          {!collapsed && (
            <div>
              <div className="text-sm font-bold tracking-tight text-white">
                ViralFlow <span className="gradient-text">AI</span>
              </div>
              <div className="text-[11px] text-slate-400">Automation Suite</div>
            </div>
          )}
        </button>
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 lg:inline-flex"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = route === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setRoute(item.id);
                setMobileOpen(false);
              }}
              className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-violet-600/20 via-indigo-600/15 to-blue-600/10 text-white ring-1 ring-violet-500/30'
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active ? 'text-violet-400' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              {!collapsed && <span className="flex-1 truncate text-left">{item.label}</span>}
              {!collapsed && item.id === 'library' && pendingReviewCount > 0 && (
                <span className="rounded-full bg-violet-500/20 px-2 py-0.5 text-[11px] font-semibold text-violet-300">
                  {pendingReviewCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* System Status Pill */}
      {!collapsed && (
        <div className="mx-3 mb-3 rounded-xl border border-slate-800/80 bg-[#0b0d16] p-3 text-xs">
          <div className="mb-2 flex items-center justify-between font-medium text-slate-300">
            <span>API Integrations</span>
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
          </div>
          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Google Gemini</span>
              {systemHealth.geminiConfigured ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <AlertTriangle className="h-3 w-3" /> Setup
                </span>
              )}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Meta Graph API</span>
              {systemHealth.metaConfigured ? (
                <span className="inline-flex items-center gap-1 text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" /> Ready
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <AlertTriangle className="h-3 w-3" /> Setup
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* User Footer */}
      <div className="border-t border-slate-800/80 p-3">
        {user ? (
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-600/30 text-xs font-bold text-violet-200">
              {user.email?.[0]?.toUpperCase() || 'U'}
            </div>
            {!collapsed && (
              <>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-slate-200">{user.email}</div>
                  <div className="text-[10px] text-emerald-400">Firebase Synced</div>
                </div>
                <button
                  onClick={signOut}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAuth}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-medium text-slate-300 hover:border-violet-500/40 hover:text-white"
          >
            <UserIcon className="h-3.5 w-3.5 text-violet-400" />
            {!collapsed && <span>{systemHealth.firebaseClientConfigured ? 'Sign In' : 'Workspace Mode'}</span>}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#07080d] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-slate-800/80 bg-[#0a0c14] transition-all duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <NavContent />
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-64 border-r border-slate-800 bg-[#0a0c14]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-1 text-slate-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            <NavContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-800/80 bg-[#07080d]/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-semibold text-white sm:text-lg">
              {NAV_ITEMS.find((i) => i.id === route)?.label || 'Dashboard'}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setRoute('upload')}
              className="btn-primary hidden sm:inline-flex"
            >
              <UploadCloud className="h-4 w-4" />
              Bulk Upload
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen((o) => !o)}
                className="relative rounded-xl border border-slate-800 bg-slate-900/70 p-2.5 text-slate-300 hover:border-slate-700 hover:text-white"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-violet-500 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-800 bg-[#0e111d] p-3 shadow-2xl">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <span className="text-xs font-semibold text-slate-200">Notifications</span>
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-[11px] text-violet-400 hover:text-violet-300"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 space-y-2 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-6 text-center text-xs text-slate-500">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          className={`rounded-xl border p-2.5 text-xs ${
                            n.read
                              ? 'border-slate-800/60 bg-slate-900/40 text-slate-400'
                              : 'border-violet-500/30 bg-violet-500/10 text-slate-200'
                          }`}
                        >
                          <div className="font-semibold">{n.title}</div>
                          <div className="mt-0.5 text-[11px] opacity-80">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
};
