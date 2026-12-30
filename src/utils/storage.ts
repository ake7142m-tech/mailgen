import {
  ActiveBatchJob,
  ActivityLog,
  EmailRecord,
  ExportSettings,
  PasswordSettings,
  UserProfile,
} from '../types';
import {
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_PASSWORD_SETTINGS,
  generateDeviceId,
} from './emailGenerator';

const LEGACY_KEYS = [
  'mailgen_emails_v1',
  'mailgen_initialized_v1',
  'mailgen_profile_v1',
  'mailgen_accounts_v1',
  'mailgen_device_id_v1',
  'mailgen_password_settings_v1',
  'mailgen_export_settings_v1',
  'mailgen_activity_logs_v1',
  'mailgen_active_job_v1',
];

const KEYS = {
  emails: 'mailgen_emails_v2',
  resetDone: 'mailgen_reset_v2',
  profile: 'mailgen_profile_v2',
  deviceId: 'mailgen_device_id_v2',
  passwordSettings: 'mailgen_password_settings_v2',
  exportSettings: 'mailgen_export_settings_v2',
  logs: 'mailgen_activity_logs_v2',
  activeJob: 'mailgen_active_job_v2',
};

/** One-time cleanup removing legacy v1 seed/guest/session records */
export function ensureCleanSystemReset(): void {
  try {
    if (window.localStorage.getItem(KEYS.resetDone) === '1') return;
    for (const key of LEGACY_KEYS) {
      window.localStorage.removeItem(key);
    }
    window.localStorage.setItem(KEYS.emails, JSON.stringify([]));
    window.localStorage.setItem(KEYS.logs, JSON.stringify([]));
    window.localStorage.removeItem(KEYS.activeJob);
    window.localStorage.removeItem(KEYS.profile);
    window.localStorage.setItem(KEYS.resetDone, '1');
  } catch {
    // Ignore storage errors
  }
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota full or unavailable in restricted context
  }
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = window.localStorage.getItem(KEYS.deviceId);
    if (existing) return existing;
    const fresh = generateDeviceId();
    window.localStorage.setItem(KEYS.deviceId, fresh);
    return fresh;
  } catch {
    return '#88492';
  }
}

export function loadEmails(): EmailRecord[] {
  ensureCleanSystemReset();
  const parsed = readJson<EmailRecord[]>(KEYS.emails, []);
  return Array.isArray(parsed) ? parsed : [];
}

export function saveEmails(emails: EmailRecord[]): void {
  writeJson(KEYS.emails, emails);
}

export function loadActiveJob(): ActiveBatchJob | null {
  ensureCleanSystemReset();
  return readJson<ActiveBatchJob | null>(KEYS.activeJob, null);
}

export function saveActiveJob(job: ActiveBatchJob | null): void {
  try {
    if (!job) {
      window.localStorage.removeItem(KEYS.activeJob);
    } else {
      writeJson(KEYS.activeJob, job);
    }
  } catch {
    // Ignore storage error
  }
}

export function loadProfile(): UserProfile | null {
  ensureCleanSystemReset();
  const saved = readJson<UserProfile | null>(KEYS.profile, null);
  if (!saved || saved.username !== 'user491') return null;
  return { ...saved, planLabel: '30 วัน' };
}

export function saveProfile(profile: UserProfile | null): void {
  try {
    if (!profile) {
      window.localStorage.removeItem(KEYS.profile);
    } else {
      writeJson(KEYS.profile, profile);
    }
  } catch {
    // Ignore storage error
  }
}

export function loadPasswordSettings(): PasswordSettings {
  ensureCleanSystemReset();
  const stored = readJson<Partial<PasswordSettings>>(KEYS.passwordSettings, {});
  return { ...DEFAULT_PASSWORD_SETTINGS, ...stored };
}

export function savePasswordSettings(settings: PasswordSettings): void {
  writeJson(KEYS.passwordSettings, settings);
}

export function loadExportSettings(): ExportSettings {
  ensureCleanSystemReset();
  const stored = readJson<Partial<ExportSettings>>(KEYS.exportSettings, {});
  return { ...DEFAULT_EXPORT_SETTINGS, ...stored };
}

export function saveExportSettings(settings: ExportSettings): void {
  writeJson(KEYS.exportSettings, settings);
}

export function loadActivityLogs(): ActivityLog[] {
  ensureCleanSystemReset();
  const logs = readJson<ActivityLog[]>(KEYS.logs, []);
  return Array.isArray(logs) ? logs : [];
}

export function saveActivityLogs(logs: ActivityLog[]): void {
  writeJson(KEYS.logs, logs.slice(0, 30));
}
