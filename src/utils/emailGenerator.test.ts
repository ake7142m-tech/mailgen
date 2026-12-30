import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BATCH_DURATION_MS,
  calculatePassFailCounts,
  countEmailsByProvider,
  createStagedBatchJob,
  DEFAULT_EXPORT_SETTINGS,
  DEFAULT_PASSWORD_SETTINGS,
  estimateStorageSize,
  extractPassingRecordsForRelease,
  filterAndSortEmails,
  formatCountdownHMS,
  formatExportContent,
  generateEmailBatch,
  generatePassword,
  generateUniqueEmailAddress,
  getJobProgress,
  LOCKED_EMAIL_COUNT,
} from './emailGenerator';

function makeSeededRng(seed = 42): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('locks domain suffix to selected provider', () => {
  const rng = makeSeededRng(101);
  const gmail = generateUniqueEmailAddress('gmail', 'random', new Set(), rng);
  const outlook = generateUniqueEmailAddress('outlook', 'name_number', new Set(), rng);
  const yahoo = generateUniqueEmailAddress('yahoo', 'readable_words', new Set(), rng);

  assert.ok(gmail.endsWith('@gmail.com'), `expected @gmail.com, got ${gmail}`);
  assert.ok(outlook.endsWith('@outlook.com'), `expected @outlook.com, got ${outlook}`);
  assert.ok(yahoo.endsWith('@yahoo.com'), `expected @yahoo.com, got ${yahoo}`);
});

test('readable_words pattern produces dot-separated lowercase words', () => {
  const rng = makeSeededRng(7);
  const addr = generateUniqueEmailAddress('outlook', 'readable_words', new Set(), rng);
  const [local, domain] = addr.split('@');
  assert.equal(domain, 'outlook.com');
  assert.match(local, /^[a-z]+\.[a-z]+$/);
});

test('batch generation creates requested count with no duplicate addresses', () => {
  const rng = makeSeededRng(2026);
  const existing = ['olivia8098@gmail.com'];
  const batch = generateEmailBatch('gmail', 'random', 50, DEFAULT_PASSWORD_SETTINGS, existing, rng);

  assert.equal(batch.length, 50);
  const unique = new Set(batch.map((b) => b.address));
  assert.equal(unique.size, 50);
  assert.equal(unique.has('olivia8098@gmail.com'), false);
});

test('password generator respects custom mode and length/character rules', () => {
  const custom = generatePassword({
    ...DEFAULT_PASSWORD_SETTINGS,
    mode: 'custom',
    customPassword: 'MyFixedPassword!1',
  });
  assert.equal(custom, 'MyFixedPassword!1');

  const rng = makeSeededRng(99);
  const generated = generatePassword({
    mode: 'random',
    customPassword: '',
    length: 16,
    includeUppercase: true,
    includeLowercase: true,
    includeNumbers: true,
    includeSymbols: true,
  }, rng);
  assert.equal(generated.length, 16);
  assert.match(generated, /[A-Z]/);
  assert.match(generated, /[a-z]/);
  assert.match(generated, /[0-9]/);
  assert.match(generated, /[!@#$%&*_-]/);
});

test('filtering, sorting, and counting emails work accurately', () => {
  const batch = [
    {
      id: '1',
      address: 'zara@gmail.com',
      password: 'p1',
      provider: 'gmail' as const,
      status: 'success' as const,
      createdAt: '2026-12-30T10:00:00.000Z',
    },
    {
      id: '2',
      address: 'alex@outlook.com',
      password: 'p2',
      provider: 'outlook' as const,
      status: 'success' as const,
      createdAt: '2026-12-30T12:00:00.000Z',
    },
    {
      id: '3',
      address: 'maya@yahoo.com',
      password: 'p3',
      provider: 'yahoo' as const,
      status: 'failed' as const,
      createdAt: '2026-12-30T11:00:00.000Z',
    },
  ];

  const counts = countEmailsByProvider(batch);
  assert.deepEqual(counts, {
    all: 3,
    gmail: 1,
    outlook: 1,
    yahoo: 1,
    success: 2,
    failed: 1,
  });

  const onlyOutlook = filterAndSortEmails(batch, 'outlook', '', 'newest');
  assert.equal(onlyOutlook.length, 1);
  assert.equal(onlyOutlook[0].address, 'alex@outlook.com');

  const searchResult = filterAndSortEmails(batch, 'all', 'zara', 'newest');
  assert.equal(searchResult.length, 1);

  const sortedAlpha = filterAndSortEmails(batch, 'all', '', 'alpha');
  assert.deepEqual(sortedAlpha.map((x) => x.address), [
    'alex@outlook.com',
    'maya@yahoo.com',
    'zara@gmail.com',
  ]);
});

test('export formats TXT and CSV cleanly', () => {
  const sample = [
    {
      id: '1',
      address: 'olivia8098@gmail.com',
      password: 'Pass:123',
      provider: 'gmail' as const,
      status: 'success' as const,
      createdAt: '2026-12-30T10:00:00.000Z',
    },
  ];

  const txt = formatExportContent(sample, 'txt', {
    ...DEFAULT_EXPORT_SETTINGS,
    includePassword: true,
    delimiter: ':',
  });
  assert.equal(txt, 'olivia8098@gmail.com:Pass:123');

  const csv = formatExportContent(sample, 'csv', {
    ...DEFAULT_EXPORT_SETTINGS,
    includePassword: true,
    includeProvider: true,
  });
  const lines = csv.split('\n');
  assert.equal(lines[0], 'email,password,provider,status,created_at');
  assert.ok(lines[1].startsWith('olivia8098@gmail.com,Pass:123,Gmail,success,'));
});

test('storage estimate handles small and large counts', () => {
  assert.equal(estimateStorageSize(10), 'ประมาณ 16 KB');
  assert.equal(estimateStorageSize(100), 'ประมาณ 160 KB');
  assert.equal(estimateStorageSize(1000), 'ประมาณ 1.6 MB');
});

test('locked batch enforces 30 emails, 30% pass rate, and 5-hour duration', () => {
  assert.equal(LOCKED_EMAIL_COUNT, 30);
  assert.equal(BATCH_DURATION_MS, 5 * 60 * 60 * 1000);
  assert.deepEqual(calculatePassFailCounts(30, 0.3), {
    total: 30,
    passed: 9,
    failed: 21,
  });

  const startMs = Date.parse('2026-12-30T05:00:00.000Z');
  const rng = makeSeededRng(3030);
  const job = createStagedBatchJob(
    'gmail',
    'readable_words',
    DEFAULT_PASSWORD_SETTINGS,
    ['olivia8098@gmail.com'],
    startMs,
    rng
  );

  assert.equal(job.totalLocked, 30);
  assert.equal(job.passTarget, 9);
  assert.equal(job.failTarget, 21);
  assert.equal(job.stagedRecords.length, 30);
  assert.equal(job.stagedRecords.filter((r) => r.status === 'success').length, 9);
  assert.equal(job.stagedRecords.filter((r) => r.status === 'failed').length, 21);
  assert.equal(new Date(job.endsAt).getTime() - startMs, BATCH_DURATION_MS);

  // Strictly blocks data release before 5 hours finish
  const halfway = extractPassingRecordsForRelease(job, startMs + BATCH_DURATION_MS / 2);
  assert.equal(halfway.released, false);
  assert.equal(halfway.passedRecords.length, 0);

  // Countdown formatting check
  const midProgress = getJobProgress(job.endsAt, job.durationMs, startMs + 90 * 60 * 1000);
  assert.equal(midProgress.isComplete, false);
  assert.equal(midProgress.percent, 30);
  assert.equal(formatCountdownHMS(midProgress.remainingMs), '03:30:00');

  // Releases ONLY the 9 passing records once 5 hours have elapsed
  const finished = extractPassingRecordsForRelease(job, startMs + BATCH_DURATION_MS);
  assert.equal(finished.released, true);
  assert.equal(finished.passedRecords.length, 9);
  assert.equal(finished.failedCount, 21);
  assert.ok(finished.passedRecords.every((r) => r.status === 'success'));
});
