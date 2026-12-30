export type EmailProvider = 'gmail' | 'outlook' | 'yahoo';

export type NamingPattern = 'random' | 'name_number' | 'readable_words';

export type EmailStatus = 'success' | 'pending' | 'failed';

export type AppTab = 'home' | 'create' | 'emails' | 'account';

export type GeneratorPhase = 'step1' | 'step2' | 'step3' | 'generating' | 'done';

export type SortOption = 'newest' | 'oldest' | 'alpha';

export type ExportFormat = 'txt' | 'csv';

export type ExportDelimiter = ':' | ',' | '|' | '\t';

export interface EmailRecord {
  id: string;
  address: string;
  password: string;
  provider: EmailProvider;
  status: EmailStatus;
  createdAt: string; // ISO string
  batchId?: string;
}

export interface PasswordSettings {
  mode: 'random' | 'custom';
  customPassword: string;
  length: number;
  includeUppercase: boolean;
  includeLowercase: boolean;
  includeNumbers: boolean;
  includeSymbols: boolean;
}

export interface ExportSettings {
  defaultFormat: ExportFormat;
  includePassword: boolean;
  includeProvider: boolean;
  delimiter: ExportDelimiter;
}

export interface ActivityLog {
  id: string;
  title: string;
  detail: string;
  createdAt: string;
  type: 'batch' | 'export' | 'clear' | 'settings';
}

export interface UserProfile {
  username: string;
  displayName: string;
  deviceId: string;
  planLabel: string;
  quotaLimit: number;
  isGuest: boolean;
  signedInAt: string;
}

export interface RegisteredAccount {
  username: string;
  passwordHash: string;
  displayName: string;
  createdAt: string;
}

export interface ActiveBatchJob {
  batchId: string;
  provider: EmailProvider;
  pattern: NamingPattern;
  totalLocked: number; // Always 30
  passTarget: number; // Always 9 (30% of 30)
  failTarget: number; // Always 21 (70% of 30)
  startedAt: string; // ISO string
  endsAt: string; // ISO string (startedAt + 5h)
  durationMs: number;
  /** Pre-staged results kept isolated and NOT committed to main emails until endsAt */
  stagedRecords: EmailRecord[];
}

export interface GenerationSummary {
  totalRequested: number;
  succeeded: number;
  failed: number;
  cancelled: boolean;
  provider: EmailProvider;
  batchId: string;
}

export interface ProviderMeta {
  id: EmailProvider;
  label: string;
  domain: string;
  description: string;
  accentColor: string;
  softBg: string;
}

export interface PatternMeta {
  id: NamingPattern;
  label: string;
  example: string;
  description: string;
}
