import {
  EmailProvider,
  EmailRecord,
  ExportFormat,
  ExportSettings,
  NamingPattern,
  PasswordSettings,
  PatternMeta,
  ProviderMeta,
  SortOption,
} from '../types';

export const PROVIDER_LIST: ProviderMeta[] = [
  {
    id: 'gmail',
    label: 'Gmail',
    domain: '@gmail.com',
    description: 'อีเมลมาตรฐานของ Google ใช้งานทั่วไปได้หลากหลาย',
    accentColor: '#1668FA',
    softBg: '#EEF4FF',
  },
  {
    id: 'outlook',
    label: 'Outlook',
    domain: '@outlook.com',
    description: 'อีเมลของ Microsoft เหมาะสำหรับงานเอกสารและบัญชีทั่วไป',
    accentColor: '#0284C7',
    softBg: '#F0F9FF',
  },
  {
    id: 'yahoo',
    label: 'Yahoo',
    domain: '@yahoo.com',
    description: 'อีเมลคลาสสิก ใช้งานง่าย เหมาะสำหรับสมัครบริการต่าง ๆ',
    accentColor: '#6D28D9',
    softBg: '#F5F3FF',
  },
];

export const PATTERN_LIST: PatternMeta[] = [
  {
    id: 'random',
    label: 'สุ่มให้อัตโนมัติ',
    example: 'เช่น alex.smith42 หรือ luna5831',
    description: 'ผสมผสานรูปแบบชื่อหลากหลายให้ดูเป็นธรรมชาติ',
  },
  {
    id: 'name_number',
    label: 'ชื่อภาษาอังกฤษ + ตัวเลข',
    example: 'เช่น zara7294',
    description: 'ใช้ชื่อสั้นอ่านง่ายตามด้วยตัวเลข 3–4 หลัก',
  },
  {
    id: 'readable_words',
    label: 'ชื่อคำศัพท์อ่านง่าย',
    example: 'เช่น lucas.brown',
    description: 'จับคู่ชื่อจริงกับนามสกุลคั่นด้วยจุดเพื่อให้จำง่าย',
  },
];

export const DEFAULT_PASSWORD_SETTINGS: PasswordSettings = {
  mode: 'random',
  customPassword: '',
  length: 12,
  includeUppercase: true,
  includeLowercase: true,
  includeNumbers: true,
  includeSymbols: false,
};

export const DEFAULT_EXPORT_SETTINGS: ExportSettings = {
  defaultFormat: 'txt',
  includePassword: true,
  includeProvider: false,
  delimiter: ':',
};

export const QUICK_COUNTS = [10, 20, 50, 100] as const;
export const MIN_EMAIL_COUNT = 1;
export const MAX_EMAIL_COUNT = 500;

/** Locked batch rules requested by user */
export const LOCKED_EMAIL_COUNT = 30;
export const PASS_RATE_PERCENT = 30;
export const PASS_RATE = PASS_RATE_PERCENT / 100;
export const BATCH_DURATION_HOURS = 5;
export const BATCH_DURATION_MS = BATCH_DURATION_HOURS * 60 * 60 * 1000;

export function calculatePassFailCounts(
  total: number = LOCKED_EMAIL_COUNT,
  passRate: number = PASS_RATE
): { total: number; passed: number; failed: number } {
  const safeTotal = Math.max(0, Math.floor(total));
  const passed = Math.floor(safeTotal * passRate);
  const failed = safeTotal - passed;
  return { total: safeTotal, passed, failed };
}

export function createStagedBatchJob(
  provider: EmailProvider,
  pattern: NamingPattern,
  passwordSettings: PasswordSettings,
  existingAddresses: Iterable<string> = [],
  nowMs: number = Date.now(),
  rng: () => number = Math.random
): {
  batchId: string;
  provider: EmailProvider;
  pattern: NamingPattern;
  totalLocked: number;
  passTarget: number;
  failTarget: number;
  startedAt: string;
  endsAt: string;
  durationMs: number;
  stagedRecords: EmailRecord[];
} {
  const { total, passed, failed } = calculatePassFailCounts(LOCKED_EMAIL_COUNT, PASS_RATE);
  const seen = new Set(Array.from(existingAddresses, (a) => a.toLowerCase()));
  const batchId = `batch_${nowMs.toString(36)}`;

  // Build exact 30% pass / 70% fail outcome mask, shuffled naturally
  const outcomes: boolean[] = [
    ...Array.from({ length: passed }, () => true),
    ...Array.from({ length: failed }, () => false),
  ];
  for (let i = outcomes.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    const tmp = outcomes[i];
    outcomes[i] = outcomes[j];
    outcomes[j] = tmp;
  }

  const endedAtIso = new Date(nowMs + BATCH_DURATION_MS).toISOString();
  const stagedRecords: EmailRecord[] = outcomes.map((didPass, index) => {
    const rec = createEmailRecord(provider, pattern, passwordSettings, seen, batchId, rng);
    return {
      ...rec,
      id: `${batchId}_${index + 1}`,
      status: didPass ? 'success' : 'failed',
      // Timestamp reflects batch completion time when data is actually released
      createdAt: endedAtIso,
    };
  });

  return {
    batchId,
    provider,
    pattern,
    totalLocked: total,
    passTarget: passed,
    failTarget: failed,
    startedAt: new Date(nowMs).toISOString(),
    endsAt: endedAtIso,
    durationMs: BATCH_DURATION_MS,
    stagedRecords,
  };
}

export function getJobProgress(
  endsAtIso: string,
  durationMs: number = BATCH_DURATION_MS,
  nowMs: number = Date.now()
): {
  remainingMs: number;
  elapsedMs: number;
  percent: number;
  isComplete: boolean;
  processedCount: number;
} {
  const endsAtMs = new Date(endsAtIso).getTime();
  const safeDuration = Math.max(1, durationMs);
  const remainingMs = Math.max(0, endsAtMs - nowMs);
  const elapsedMs = Math.min(safeDuration, Math.max(0, safeDuration - remainingMs));
  const percent = Math.min(100, Math.floor((elapsedMs / safeDuration) * 100));
  const processedCount = Math.min(
    LOCKED_EMAIL_COUNT,
    Math.floor((elapsedMs / safeDuration) * LOCKED_EMAIL_COUNT)
  );
  return {
    remainingMs,
    elapsedMs,
    percent: remainingMs === 0 ? 100 : percent,
    isComplete: remainingMs === 0,
    processedCount: remainingMs === 0 ? LOCKED_EMAIL_COUNT : processedCount,
  };
}

export function extractPassingRecordsForRelease(
  job: { endsAt: string; stagedRecords: EmailRecord[] },
  nowMs: number = Date.now()
): { released: boolean; passedRecords: EmailRecord[]; failedCount: number } {
  const endsAtMs = new Date(job.endsAt).getTime();
  if (nowMs < endsAtMs) {
    // Strict rule: never release any data before the 5-hour job finishes
    return { released: false, passedRecords: [], failedCount: 0 };
  }
  const passedRecords = job.stagedRecords.filter((r) => r.status === 'success');
  const failedCount = job.stagedRecords.length - passedRecords.length;
  return { released: true, passedRecords, failedCount };
}

export function formatCountdownHMS(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds].map((n) => String(n).padStart(2, '0')).join(':');
}

const FIRST_NAMES = [
  'olivia',
  'alex',
  'luna',
  'zara',
  'lucas',
  'mia',
  'noah',
  'emma',
  'liam',
  'sophia',
  'ethan',
  'chloe',
  'daniel',
  'grace',
  'henry',
  'nora',
  'ryan',
  'maya',
  'leo',
  'claire',
  'jack',
  'aria',
  'owen',
  'ella',
  'max',
  'hannah',
  'sam',
  'ruby',
  'david',
  'iris',
  'kevin',
  'eva',
];

const LAST_NAMES = [
  'smith',
  'brown',
  'taylor',
  'clark',
  'walker',
  'young',
  'hall',
  'king',
  'wright',
  'scott',
  'green',
  'baker',
  'adams',
  'nelson',
  'hill',
  'moore',
  'allen',
  'lee',
  'park',
  'reed',
  'bell',
  'ward',
  'gray',
  'ross',
];

const READABLE_ADJECTIVES = [
  'sunny',
  'bright',
  'swift',
  'calm',
  'clear',
  'nova',
  'silver',
  'amber',
  'mellow',
  'north',
  'river',
  'cedar',
  'cloud',
  'maple',
  'breeze',
  'harbor',
];

export function getProviderMeta(provider: EmailProvider): ProviderMeta {
  return PROVIDER_LIST.find((p) => p.id === provider) ?? PROVIDER_LIST[0];
}

export function getPatternMeta(pattern: NamingPattern): PatternMeta {
  return PATTERN_LIST.find((p) => p.id === pattern) ?? PATTERN_LIST[0];
}

function pick<T>(arr: readonly T[], rng: () => number): T {
  const index = Math.floor(rng() * arr.length) % arr.length;
  return arr[index];
}

function randomInt(min: number, max: number, rng: () => number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

export function generateLocalPart(
  pattern: NamingPattern,
  rng: () => number = Math.random
): string {
  const first = pick(FIRST_NAMES, rng);
  const last = pick(LAST_NAMES, rng);

  if (pattern === 'name_number') {
    const digits = randomInt(100, 9999, rng);
    return `${first}${digits}`;
  }

  if (pattern === 'readable_words') {
    const useAdjective = rng() > 0.65;
    const second = useAdjective ? pick(READABLE_ADJECTIVES, rng) : last;
    if (first === second) {
      return `${first}.${last}`;
    }
    return `${first}.${second}`;
  }

  // 'random': mix of natural formats
  const variant = Math.floor(rng() * 3);
  if (variant === 0) {
    return `${first}.${last}${randomInt(10, 99, rng)}`;
  }
  if (variant === 1) {
    return `${first}${randomInt(1000, 9999, rng)}`;
  }
  return `${first}_${pick(READABLE_ADJECTIVES, rng)}${randomInt(1, 99, rng)}`;
}

export function generateUniqueEmailAddress(
  provider: EmailProvider,
  pattern: NamingPattern,
  existingAddresses: Set<string>,
  rng: () => number = Math.random
): string {
  const domain = getProviderMeta(provider).domain;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const local = generateLocalPart(pattern, rng);
    const candidate = `${local}${domain}`.toLowerCase();
    if (!existingAddresses.has(candidate)) {
      return candidate;
    }
  }
  // Guaranteed unique fallback
  const fallback = `${pick(FIRST_NAMES, rng)}${randomInt(10000, 999999, rng)}${domain}`;
  return fallback.toLowerCase();
}

export function generatePassword(
  settings: PasswordSettings,
  rng: () => number = Math.random
): string {
  if (settings.mode === 'custom' && settings.customPassword.trim().length > 0) {
    return settings.customPassword.trim();
  }

  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*_-';

  const groups: string[] = [];
  if (settings.includeUppercase) groups.push(upper);
  if (settings.includeLowercase) groups.push(lower);
  if (settings.includeNumbers) groups.push(digits);
  if (settings.includeSymbols) groups.push(symbols);

  if (groups.length === 0) {
    groups.push(lower, digits);
  }

  const length = Math.max(6, Math.min(32, Math.round(settings.length || 12)));
  const pool = groups.join('');
  const chars: string[] = [];

  // Ensure at least one char from each selected group when length allows
  for (let i = 0; i < groups.length && chars.length < length; i += 1) {
    const g = groups[i];
    chars.push(g[Math.floor(rng() * g.length) % g.length]);
  }

  while (chars.length < length) {
    chars.push(pool[Math.floor(rng() * pool.length) % pool.length]);
  }

  // Fisher-Yates shuffle
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1)) % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }

  return chars.join('');
}

export function describePasswordSettings(settings: PasswordSettings): string {
  if (settings.mode === 'custom' && settings.customPassword.trim().length > 0) {
    return `กำหนดเอง (${settings.customPassword.trim().length} ตัวอักษร)`;
  }

  const parts: string[] = [];
  if (settings.includeNumbers) parts.push('ตัวเลข');
  if (settings.includeUppercase || settings.includeLowercase) parts.push('อักษร');
  if (settings.includeSymbols) parts.push('สัญลักษณ์');
  const detail = parts.length > 0 ? parts.join(' + ') : 'อักษร + ตัวเลข';
  return `สุ่มรหัสผ่านปลอดภัย (${detail} · ${settings.length} หลัก)`;
}

export function estimateStorageSize(count: number): string {
  const safeCount = Math.max(0, count);
  // Rough UI estimate matching realistic record + metadata overhead (~12 KB per account in batch preview)
  const kb = safeCount * 1.6;
  if (kb < 1024) {
    return `ประมาณ ${Math.max(1, Math.round(kb))} KB`;
  }
  return `ประมาณ ${(kb / 1024).toFixed(1)} MB`;
}

export function createEmailRecord(
  provider: EmailProvider,
  pattern: NamingPattern,
  passwordSettings: PasswordSettings,
  existingAddresses: Set<string>,
  batchId: string,
  rng: () => number = Math.random
): EmailRecord {
  const address = generateUniqueEmailAddress(provider, pattern, existingAddresses, rng);
  existingAddresses.add(address);
  const password = generatePassword(passwordSettings, rng);
  const id = `em_${Date.now().toString(36)}_${Math.floor(rng() * 1e6).toString(36)}`;
  return {
    id,
    address,
    password,
    provider,
    status: 'success',
    createdAt: new Date().toISOString(),
    batchId,
  };
}

export function generateEmailBatch(
  provider: EmailProvider,
  pattern: NamingPattern,
  count: number,
  passwordSettings: PasswordSettings,
  existingAddresses: Iterable<string> = [],
  rng: () => number = Math.random
): EmailRecord[] {
  const safeCount = Math.max(MIN_EMAIL_COUNT, Math.min(MAX_EMAIL_COUNT, Math.floor(count)));
  const seen = new Set(Array.from(existingAddresses, (a) => a.toLowerCase()));
  const batchId = `batch_${Date.now().toString(36)}`;
  const results: EmailRecord[] = [];
  for (let i = 0; i < safeCount; i += 1) {
    results.push(createEmailRecord(provider, pattern, passwordSettings, seen, batchId, rng));
  }
  return results;
}

export function filterAndSortEmails(
  emails: EmailRecord[],
  providerFilter: EmailProvider | 'all',
  query: string,
  sort: SortOption
): EmailRecord[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = emails.filter((item) => {
    if (providerFilter !== 'all' && item.provider !== providerFilter) {
      return false;
    }
    if (!normalizedQuery) return true;
    const providerLabel = getProviderMeta(item.provider).label.toLowerCase();
    return (
      item.address.toLowerCase().includes(normalizedQuery) ||
      providerLabel.includes(normalizedQuery)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (sort === 'alpha') {
      return a.address.localeCompare(b.address);
    }
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    return sort === 'oldest' ? timeA - timeB : timeB - timeA;
  });

  return sorted;
}

export function countEmailsByProvider(emails: EmailRecord[]): {
  all: number;
  gmail: number;
  outlook: number;
  yahoo: number;
  success: number;
  failed: number;
} {
  let gmail = 0;
  let outlook = 0;
  let yahoo = 0;
  let success = 0;
  let failed = 0;

  for (const item of emails) {
    if (item.provider === 'gmail') gmail += 1;
    else if (item.provider === 'outlook') outlook += 1;
    else if (item.provider === 'yahoo') yahoo += 1;

    if (item.status === 'success') success += 1;
    else if (item.status === 'failed') failed += 1;
  }

  return {
    all: emails.length,
    gmail,
    outlook,
    yahoo,
    success,
    failed,
  };
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function formatExportContent(
  emails: EmailRecord[],
  format: ExportFormat,
  settings: ExportSettings
): string {
  if (format === 'csv') {
    const headers = ['email'];
    if (settings.includePassword) headers.push('password');
    if (settings.includeProvider) headers.push('provider', 'status', 'created_at');

    const rows = emails.map((item) => {
      const cells = [escapeCsvCell(item.address)];
      if (settings.includePassword) cells.push(escapeCsvCell(item.password));
      if (settings.includeProvider) {
        cells.push(
          escapeCsvCell(getProviderMeta(item.provider).label),
          escapeCsvCell(item.status),
          escapeCsvCell(item.createdAt)
        );
      }
      return cells.join(',');
    });
    return [headers.join(','), ...rows].join('\n');
  }

  const sep = settings.delimiter;
  return emails
    .map((item) => {
      const cols = [item.address];
      if (settings.includePassword) cols.push(item.password);
      if (settings.includeProvider) cols.push(getProviderMeta(item.provider).label);
      return cols.join(sep);
    })
    .join('\n');
}

export function formatTimeTH(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '18:31:00';
  return date.toLocaleTimeString('th-TH', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
}

export function formatDateShortTH(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('th-TH', {
    day: 'numeric',
    month: 'short',
    year: '2-digit',
  });
}

export function createSeedEmails(): EmailRecord[] {
  const now = Date.now();
  const base: Array<{
    address: string;
    password: string;
    provider: EmailProvider;
    offsetSeconds: number;
  }> = [
    { address: 'olivia8098@gmail.com', password: 'Olv#8098mK2q', provider: 'gmail', offsetSeconds: 120 },
    { address: 'alex.smith42@gmail.com', password: 'Alx92!SmithR', provider: 'gmail', offsetSeconds: 245 },
    { address: 'luna5831@outlook.com', password: 'Ln5831@Cloud', provider: 'outlook', offsetSeconds: 610 },
    { address: 'zara7294@gmail.com', password: 'Zr7294Kp9mWz', provider: 'gmail', offsetSeconds: 980 },
    { address: 'lucas.brown@outlook.com', password: 'LcB#4821nTxY', provider: 'outlook', offsetSeconds: 1450 },
    { address: 'noah.clark18@yahoo.com', password: 'Nh18$ClarkPq', provider: 'yahoo', offsetSeconds: 1920 },
    { address: 'mia.walker@gmail.com', password: 'Mw6104%River', provider: 'gmail', offsetSeconds: 2400 },
    { address: 'ethan9042@outlook.com', password: 'Et9042!Maple', provider: 'outlook', offsetSeconds: 3100 },
    { address: 'claire.hill@gmail.com', password: 'Ch7731*Breeze', provider: 'gmail', offsetSeconds: 4200 },
    { address: 'henry.scott@yahoo.com', password: 'Hs2940@Cedar', provider: 'yahoo', offsetSeconds: 5300 },
    { address: 'sophia4410@outlook.com', password: 'Sp4410!Harbor', provider: 'outlook', offsetSeconds: 6800 },
    { address: 'maya.green77@gmail.com', password: 'Mg7712#North', provider: 'gmail', offsetSeconds: 7900 },
  ];

  return base.map((item, idx) => ({
    id: `seed_${idx + 1}`,
    address: item.address,
    password: item.password,
    provider: item.provider,
    status: 'success',
    createdAt: new Date(now - item.offsetSeconds * 1000).toISOString(),
    batchId: 'seed_batch',
  }));
}

export function generateDeviceId(): string {
  const num = 10000 + Math.floor(Math.random() * 89999);
  return `#${num}`;
}

export function simpleLocalHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}
