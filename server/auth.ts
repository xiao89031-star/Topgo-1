import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { AdminAccount, RolePermission, UserAccount } from '../src/types/topgo';
import { TopGoDatabase, nowTimestamp } from './db';
import { hasPermission } from './permissions';

export interface AuthenticatedAdmin {
  id: string;
  name: string;
  email: string;
  roleId: string;
  roleName: string;
  permissions: string[];
}

export interface AuthedRequest extends Request {
  admin?: AuthenticatedAdmin;
}

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function isEnvPasscodeConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
}

export function hasAnyClaimedAdminPassword(db: TopGoDatabase): boolean {
  const row = db.db.prepare('SELECT COUNT(*) as cnt FROM admin_credentials').get() as { cnt: number };
  return (row?.cnt ?? 0) > 0;
}

export function setAdminPassword(db: TopGoDatabase, adminId: string, password: string): void {
  const hash = hashPassword(password);
  db.db
    .prepare(
      `INSERT INTO admin_credentials (admin_id, password_hash, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(admin_id) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at`
    )
    .run(adminId, hash, nowTimestamp());
}

export function verifyAdminCredentials(db: TopGoDatabase, email: string, password: string): AdminAccount | null {
  const normalizedEmail = email.trim().toLowerCase();
  const admins = db.listCollection<AdminAccount>('adminAccounts');
  const account = admins.find((a) => a.email.toLowerCase() === normalizedEmail);
  if (!account || account.status !== 'active') return null;

  // Configured server-side ADMIN_PASSCODE overrides claimed hash for Super Admin accounts
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode && account.roleId === 'role_super') {
    const aBuf = Buffer.from(password);
    const bBuf = Buffer.from(envPasscode);
    if (aBuf.length === bBuf.length && crypto.timingSafeEqual(aBuf, bBuf)) {
      return account;
    }
  }

  const credRow = db.db
    .prepare('SELECT password_hash FROM admin_credentials WHERE admin_id = ?')
    .get(account.id) as { password_hash: string } | undefined;

  if (!credRow) return null;
  if (!verifyPassword(password, credRow.password_hash)) return null;
  return account;
}

export function createAdminSession(db: TopGoDatabase, adminId: string): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.db
    .prepare('INSERT INTO admin_sessions (token_hash, admin_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash, adminId, expiresAt, nowTimestamp());

  // Update admin lastActive
  const acc = db.getEntity<AdminAccount>('adminAccounts', adminId);
  if (acc) {
    db.upsertEntity('adminAccounts', { ...acc, lastActive: nowTimestamp() }, { status: acc.status, parentId: acc.roleId });
  }
  return { token, expiresAt };
}

export function revokeAdminSession(db: TopGoDatabase, token: string): void {
  db.db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(token));
}

export function resolveAdminFromToken(db: TopGoDatabase, token: string): AuthenticatedAdmin | null {
  const tokenHash = hashToken(token);
  const row = db.db
    .prepare('SELECT admin_id, expires_at FROM admin_sessions WHERE token_hash = ?')
    .get(tokenHash) as { admin_id: string; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.db.prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  const account = db.getEntity<AdminAccount>('adminAccounts', row.admin_id);
  if (!account || account.status !== 'active') return null;
  const role = db.getEntity<RolePermission>('roles', account.roleId);
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    roleId: account.roleId,
    roleName: role?.name ?? account.roleId,
    permissions: role?.permissions ?? [],
  };
}

export function createAuthMiddleware(db: TopGoDatabase) {
  const requireAdminAuth = (req: AuthedRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in to Platform CMS.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const admin = resolveAdminFromToken(db, token);
    if (!admin) {
      res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
      return;
    }
    req.admin = admin;
    next();
  };

  const requirePermission = (permissionKey: string) => {
    return (req: AuthedRequest, res: Response, next: NextFunction): void => {
      if (!req.admin) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      if (!hasPermission(req.admin.permissions, permissionKey)) {
        res.status(403).json({
          error: `Permission denied: your role (${req.admin.roleName}) lacks "${permissionKey}".`,
          requiredPermission: permissionKey,
        });
        return;
      }
      next();
    };
  };

  return { requireAdminAuth, requirePermission };
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '***';
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\s+/g, '');
  if (digits.length <= 4) return '****';
  return `${digits.slice(0, 4)} **** ${digits.slice(-3)}`;
}

export function sanitizeUserForAdmin(user: UserAccount, permissions: string[]): UserAccount {
  if (hasPermission(permissions, 'users.pii.read')) {
    return { ...user, piiMasked: false };
  }
  return {
    ...user,
    email: maskEmail(user.email),
    phone: maskPhone(user.phone),
    piiMasked: true,
  };
}

export interface UserAuthedRequest extends Request {
  user?: UserAccount;
  userToken?: string;
}

export function createUserSession(db: TopGoDatabase, userId: string): { token: string; expiresAt: number } {
  const token = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(token);
  const expiresAt = Date.now() + SESSION_TTL_MS;
  db.db
    .prepare('INSERT INTO user_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)')
    .run(tokenHash, userId, expiresAt, nowTimestamp());
  return { token, expiresAt };
}

export function revokeUserSession(db: TopGoDatabase, token: string): void {
  db.db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').run(hashToken(token));
}

export function resolveUserFromToken(db: TopGoDatabase, token: string): UserAccount | null {
  const tokenHash = hashToken(token);
  const row = db.db
    .prepare('SELECT user_id, expires_at FROM user_sessions WHERE token_hash = ?')
    .get(tokenHash) as { user_id: string; expires_at: number } | undefined;
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    db.db.prepare('DELETE FROM user_sessions WHERE token_hash = ?').run(tokenHash);
    return null;
  }
  const user = db.getEntity<UserAccount>('users', row.user_id);
  if (!user || user.status !== 'active') return null;
  return user;
}

export function requireUserAuth(db: TopGoDatabase) {
  return (req: UserAuthedRequest, res: Response, next: NextFunction): void => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'User authentication required. Please sign in to your TopGo account.' });
      return;
    }
    const token = authHeader.slice(7).trim();
    const user = resolveUserFromToken(db, token);
    if (!user) {
      res.status(401).json({ error: 'User session expired, invalid, or account suspended.' });
      return;
    }
    req.user = user;
    req.userToken = token;
    next();
  };
}

