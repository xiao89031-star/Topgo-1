import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { TopGoLogo } from '../shared/TopGoBrand';
import { AdminSessionUser, apiRequest } from '../../services/platformApi';

interface AuthStatusResponse {
  requiresInitialSetup: boolean;
  envPasscodeConfigured: boolean;
  superAdminEmail: string;
  availableAdminEmails: {
    id: string;
    name: string;
    email: string;
    roleId: string;
    roleName: string;
  }[];
}

export const PlatformAuthGate: React.FC<{
  onAuthenticated: (token: string, admin: AdminSessionUser) => void;
}> = ({ onAuthenticated }) => {
  const [status, setStatus] = useState<AuthStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState('vannak@topgo.app');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadStatus = async () => {
    setLoading(true);
    setError('');
    const res = await apiRequest<AuthStatusResponse>('/api/auth/status');
    if (res.ok && res.data) {
      setStatus(res.data);
      setEmail(res.data.superAdminEmail || 'vannak@topgo.app');
    } else {
      setError(res.error || 'Could not reach TopGo backend authentication service.');
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadStatus();
  }, []);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.trim().length < 8) {
      setError('Admin password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    const res = await apiRequest<{ token: string; admin: AdminSessionUser }>('/api/auth/bootstrap', {
      method: 'POST',
      body: { email, password: password.trim() },
    });
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Initial setup failed.');
      return;
    }
    onAuthenticated(res.data.token, res.data.admin);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your admin email and password.');
      return;
    }
    setSubmitting(true);
    const res = await apiRequest<{ token: string; admin: AdminSessionUser }>('/api/auth/login', {
      method: 'POST',
      body: { email: email.trim(), password },
    });
    setSubmitting(false);
    if (!res.ok || !res.data) {
      setError(res.error || 'Sign-in failed.');
      return;
    }
    onAuthenticated(res.data.token, res.data.admin);
  };

  return (
    <div className="min-h-[calc(100vh-44px)] bg-slate-100/75 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between">
          <TopGoLogo variant="orange" subtitle="Platform Admin CMS" />
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-orange-50 text-orange-700 text-[11px] font-semibold">
            <Lock className="w-3 h-3" />
            <span>RBAC Protected</span>
          </span>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-5 h-5 text-orange-500 animate-spin" />
              <span>Checking backend admin authentication status...</span>
            </div>
          ) : status?.requiresInitialSetup ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <div className="p-3.5 rounded-lg bg-orange-50 border border-orange-200 text-xs text-orange-900 space-y-1">
                <p className="font-semibold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-orange-600" />
                  <span>First-Run Super Admin Setup</span>
                </p>
                <p className="text-orange-800 leading-relaxed">
                  Set the initial Super Admin password stored securely on the backend database. Once claimed, this setup locks automatically.
                </p>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Super Admin Email
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-slate-50"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Create Super Admin Password (min 8 characters) *
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Enter a strong admin password"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Confirm Password *
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  minLength={8}
                  placeholder="Re-enter password"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {error && (
                <p role="alert" className="text-xs text-rose-600 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                {submitting ? 'Claiming Super Admin...' : 'Claim Super Admin & Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h1 className="font-display font-bold text-slate-900 text-lg">
                  Sign in to Platform CMS
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  All configurations, approvals, and sensitive operations are verified on the backend.
                </p>
              </div>

              <label className="block text-xs font-medium text-slate-700">
                Admin Account Email
                <select
                  aria-label="Select admin account email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  {(status?.availableAdminEmails ?? []).map((a) => (
                    <option key={a.id} value={a.email}>
                      {a.name} ({a.roleName}) — {a.email}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-medium text-slate-700">
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="Enter admin password"
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </label>

              {error && (
                <p role="alert" className="text-xs text-rose-600 font-medium">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Signing In...' : 'Sign In to Platform CMS'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
