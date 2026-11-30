import React, { useCallback, useEffect, useState } from 'react';
import { Bell, Plus, Send, ShieldCheck } from 'lucide-react';
import { useTopGo } from '../../context/TopGoContext';
import { apiRequest } from '../../services/platformApi';
import type { NotificationTemplate, PlatformNotificationDispatch } from '../../types/topgo';
import { StatusLabel } from '../shared/TopGoBrand';
import {
  PlatformErrorState,
  PlatformLoadingState,
  PlatformPermissionDenied,
} from './PlatformUi';

interface NotificationsPayload {
  templates: NotificationTemplate[];
  dispatches: PlatformNotificationDispatch[];
}

export const PlatformNotifications: React.FC = () => {
  const { hasAdminPermission, refreshFromBackend, showToast } = useTopGo();
  const [data, setData] = useState<NotificationsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'dispatch' | 'templates'>('dispatch');

  // Dispatch form
  const [channel, setChannel] = useState<'push' | 'in_app'>('in_app');
  const [audience, setAudience] = useState<PlatformNotificationDispatch['targetAudience']>('all_users');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  // Template form
  const [tplName, setTplName] = useState('');
  const [tplChannel, setTplChannel] = useState<'push' | 'in_app'>('in_app');
  const [tplAudience, setTplAudience] = useState<'users' | 'merchants' | 'both'>('users');
  const [tplTitle, setTplTitle] = useState('');
  const [tplBody, setTplBody] = useState('');

  const canManage = hasAdminPermission('notifications.manage');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<NotificationsPayload>('/api/platform/notifications');
    if (res.ok && res.data) {
      setData(res.data);
    } else {
      setError(res.error || 'Failed to load notification data.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (hasAdminPermission('notifications.read')) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [hasAdminPermission, loadData]);

  if (!hasAdminPermission('notifications.read')) {
    return <PlatformPermissionDenied moduleName="Notification Management" requiredPermission="notifications.read" />;
  }

  if (loading) return <PlatformLoadingState label="Loading notification templates and dispatch logs..." />;
  if (error || !data) {
    return <PlatformErrorState message={error || 'Unable to load notifications.'} onRetry={loadData} />;
  }

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    setSending(true);
    const res = await apiRequest('/api/platform/notifications/dispatch', {
      method: 'POST',
      body: { channel, targetAudience: audience, title: title.trim(), body: body.trim() },
    });
    setSending(false);
    if (!res.ok) {
      showToast(res.error || 'Failed to record notification dispatch.');
      return;
    }
    showToast('Notification logged in Safe Mode (no external push sent).');
    setTitle('');
    setBody('');
    await loadData();
    await refreshFromBackend();
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tplName.trim() || !tplTitle.trim()) return;
    const res = await apiRequest('/api/platform/notifications/templates', {
      method: 'POST',
      body: {
        name: tplName.trim(),
        channel: tplChannel,
        audience: tplAudience,
        titleTemplate: tplTitle.trim(),
        bodyTemplate: tplBody.trim(),
        status: 'active',
      },
    });
    if (!res.ok) {
      showToast(res.error || 'Failed to create template.');
      return;
    }
    showToast('Notification template created.');
    setTplName('');
    setTplTitle('');
    setTplBody('');
    await loadData();
    await refreshFromBackend();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-bold text-slate-900 text-xl">Notification Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage reusable notification templates and dispatch platform announcements
          </p>
        </div>
        <div className="inline-flex p-1 bg-slate-200/80 rounded-lg self-start text-xs">
          <button
            type="button"
            onClick={() => setTab('dispatch')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'dispatch' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Dispatch & History ({data.dispatches.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('templates')}
            className={`px-3 py-1.5 rounded-md font-semibold cursor-pointer ${
              tab === 'templates' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'
            }`}
          >
            Templates ({data.templates.length})
          </button>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs text-emerald-900 flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          <strong>Safe Dispatch Mode:</strong> Dispatches are persisted in the platform database and audit log without
          triggering real external push gateways during testing.
        </span>
      </div>

      {tab === 'dispatch' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {canManage && (
            <form
              onSubmit={handleDispatch}
              className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs self-start"
            >
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Send className="w-4 h-4 text-orange-500" />
                Send Announcement / Notice
              </h2>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as 'push' | 'in_app')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="in_app">In-App Inbox</option>
                    <option value="push">Push (Simulated Queue)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Audience</label>
                  <select
                    value={audience}
                    onChange={(e) => setAudience(e.target.value as PlatformNotificationDispatch['targetAudience'])}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="all_users">All Users</option>
                    <option value="all_merchants">All Merchants</option>
                    <option value="specific_user">Specific User</option>
                    <option value="specific_merchant">Specific Merchant</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Weekend Best Deals Are Live!"
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Message Body *</label>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Write announcement message..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
              >
                {sending ? 'Dispatching...' : 'Record Notification Dispatch'}
              </button>
            </form>
          )}

          <div className={`${canManage ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-xl border border-slate-200 overflow-hidden`}>
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-500" />
              <h2 className="font-display font-bold text-slate-900 text-sm">Dispatch History</h2>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {data.dispatches.length === 0 ? (
                <p className="p-6 text-center text-slate-500">No dispatches recorded yet.</p>
              ) : (
                data.dispatches.map((d) => (
                  <div key={d.id} className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-slate-900">{d.title}</p>
                      <p className="text-slate-600 mt-0.5">{d.body}</p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {d.channel.toUpperCase()} · {d.targetAudience} · Sent by {d.sentBy} · {d.createdAt}
                      </p>
                    </div>
                    <StatusLabel status={d.deliveryStatus.replace(/_/g, ' ')} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {canManage && (
            <form
              onSubmit={handleCreateTemplate}
              className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3 text-xs self-start"
            >
              <h2 className="font-display font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-orange-500" />
                New Notification Template
              </h2>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Template Name *</label>
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Channel</label>
                  <select
                    value={tplChannel}
                    onChange={(e) => setTplChannel(e.target.value as 'push' | 'in_app')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="in_app">In-App</option>
                    <option value="push">Push</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Audience</label>
                  <select
                    value={tplAudience}
                    onChange={(e) => setTplAudience(e.target.value as 'users' | 'merchants' | 'both')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="users">Users</option>
                    <option value="merchants">Merchants</option>
                    <option value="both">Both</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title Template *</label>
                <input
                  type="text"
                  required
                  value={tplTitle}
                  onChange={(e) => setTplTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Body Template</label>
                <textarea
                  rows={3}
                  value={tplBody}
                  onChange={(e) => setTplBody(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2 bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-lg cursor-pointer"
              >
                Save Template
              </button>
            </form>
          )}
          <div className={`${canManage ? 'lg:col-span-7' : 'lg:col-span-12'} bg-white rounded-xl border border-slate-200 overflow-hidden`}>
            <div className="divide-y divide-slate-100 text-xs">
              {data.templates.map((tpl) => (
                <div key={tpl.id} className="p-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{tpl.name}</p>
                    <p className="text-slate-700 font-medium mt-0.5">{tpl.titleTemplate}</p>
                    <p className="text-slate-500 mt-0.5">{tpl.bodyTemplate}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {tpl.channel.toUpperCase()} · Audience: {tpl.audience} · Updated {tpl.updatedAt}
                    </p>
                  </div>
                  <StatusLabel status={tpl.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
