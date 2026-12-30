import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Home,
  PlusCircle,
  Mail,
  User,
  Bell,
  LogOut,
  ArrowLeft,
} from 'lucide-react';
import {
  ActiveBatchJob,
  ActivityLog,
  AppTab,
  EmailProvider,
  EmailRecord,
  ExportSettings,
  GenerationSummary,
  GeneratorPhase,
  NamingPattern,
  PasswordSettings,
  UserProfile,
} from './types';
import {
  createStagedBatchJob,
  extractPassingRecordsForRelease,
  formatExportContent,
  getJobProgress,
  getProviderMeta,
  LOCKED_EMAIL_COUNT,
} from './utils/emailGenerator';
import { verifyLoginCredentials } from './utils/auth';
import {
  getOrCreateDeviceId,
  loadActiveJob,
  loadActivityLogs,
  loadEmails,
  loadExportSettings,
  loadPasswordSettings,
  loadProfile,
  saveActiveJob,
  saveActivityLogs,
  saveEmails,
  saveExportSettings,
  savePasswordSettings,
  saveProfile,
} from './utils/storage';
import { AppLogoMark } from './components/ProviderIcon';
import { LoginView } from './components/LoginView';
import { HomeView } from './components/HomeView';
import { CreateEmailView } from './components/CreateEmailView';
import { MyEmailsView } from './components/MyEmailsView';
import { AccountView } from './components/AccountView';
import { ActiveModalType, SettingsModals } from './components/SettingsModals';
import { Toast, ToastMessage } from './components/Toast';

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'หน้าหลัก', icon: Home },
  { id: 'create', label: 'สร้างอีเมล', icon: PlusCircle },
  { id: 'emails', label: 'อีเมลของฉัน', icon: Mail },
  { id: 'account', label: 'บัญชี', icon: User },
];

const TAB_TITLES: Record<AppTab, string> = {
  home: 'หน้าหลัก',
  create: 'สร้างอีเมล',
  emails: 'อีเมลของฉัน',
  account: 'บัญชี',
};

export default function App() {
  const [profile, setProfile] = useState<UserProfile | null>(() => loadProfile());

  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [emails, setEmails] = useState<EmailRecord[]>(() => loadEmails());
  const [passwordSettings, setPasswordSettings] = useState<PasswordSettings>(() =>
    loadPasswordSettings()
  );
  const [exportSettings, setExportSettings] = useState<ExportSettings>(() =>
    loadExportSettings()
  );
  const [logs, setLogs] = useState<ActivityLog[]>(() => loadActivityLogs());

  // Persistent 5-hour deferred-commit batch state
  const [activeJob, setActiveJob] = useState<ActiveBatchJob | null>(() => loadActiveJob());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Generator wizard state
  const [genPhase, setGenPhase] = useState<GeneratorPhase>(() => {
    const savedJob = loadActiveJob();
    return savedJob ? 'generating' : 'step1';
  });
  const [genProvider, setGenProvider] = useState<EmailProvider>(
    () => loadActiveJob()?.provider ?? 'gmail'
  );
  const [genPattern, setGenPattern] = useState<NamingPattern>(
    () => loadActiveJob()?.pattern ?? 'random'
  );
  const [lastBatchRecords, setLastBatchRecords] = useState<EmailRecord[]>([]);
  const [genSummary, setGenSummary] = useState<GenerationSummary | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const toastTimerRef = useRef<number | null>(null);
  const emailsRef = useRef<EmailRecord[]>(emails);

  useEffect(() => {
    emailsRef.current = emails;
  }, [emails]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2600);
  }, []);

  const pushLog = useCallback((title: string, detail: string, type: ActivityLog['type']) => {
    const entry: ActivityLog = {
      id: `log_${Date.now().toString(36)}`,
      title,
      detail,
      createdAt: new Date().toISOString(),
      type,
    };
    setLogs((prev) => {
      const next = [entry, ...prev].slice(0, 30);
      saveActivityLogs(next);
      return next;
    });
  }, []);

  // Finalize an active 5-hour job ONLY once endsAt has been reached
  const finalizeJobIfDue = useCallback(
    (job: ActiveBatchJob, currentNowMs: number) => {
      const release = extractPassingRecordsForRelease(job, currentNowMs);
      if (!release.released) return false;

      // Commit ONLY the passing (30%) records; never commit failed records
      const committed = release.passedRecords;
      const existingIds = new Set(emailsRef.current.map((e) => e.id));
      const newOnes = committed.filter((r) => !existingIds.has(r.id));

      if (newOnes.length > 0) {
        const nextAll = [...newOnes, ...emailsRef.current];
        emailsRef.current = nextAll;
        setEmails(nextAll);
        saveEmails(nextAll);
      }

      setActiveJob(null);
      saveActiveJob(null);
      setLastBatchRecords(committed);
      setGenSummary({
        totalRequested: job.totalLocked,
        succeeded: committed.length,
        failed: release.failedCount,
        cancelled: false,
        provider: job.provider,
        batchId: job.batchId,
      });
      setGenPhase('done');

      pushLog(
        `สร้าง ${getProviderMeta(job.provider).label} เสร็จสิ้น`,
        `บันทึกสำเร็จ ${committed.length} จาก ${job.totalLocked} บัญชี`,
        'batch'
      );
      showToast(`สร้างอีเมลเสร็จสมบูรณ์ (${committed.length} บัญชี)`, 'success');
      return true;
    },
    [pushLog, showToast]
  );

  // Wall-clock 1-second timer for active 5-hour batch job
  useEffect(() => {
    if (!activeJob) return;

    const tick = () => {
      const current = Date.now();
      setNowMs(current);
      finalizeJobIfDue(activeJob, current);
    };

    // Immediate check on mount / job change
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [activeJob, finalizeJobIfDue]);

  const jobProgress = activeJob
    ? getJobProgress(activeJob.endsAt, activeJob.durationMs, nowMs)
    : { remainingMs: 0, elapsedMs: 0, percent: 0, isComplete: true, processedCount: 0 };

  const pendingCount = activeJob ? activeJob.totalLocked : 0;

  const copyText = async (text: string, successMessage: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const el = document.createElement('textarea');
        el.value = text;
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
      }
      showToast(successMessage, 'success');
    } catch {
      showToast('ไม่สามารถคัดลอกได้ กรุณาลองอีกครั้ง', 'error');
    }
  };

  const downloadFile = (records: EmailRecord[], format: 'txt' | 'csv', filenamePrefix: string) => {
    if (records.length === 0) {
      showToast('ไม่มีข้อมูลสำหรับส่งออก', 'info');
      return;
    }
    const content = formatExportContent(records, format, exportSettings);
    const mime = format === 'csv' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    a.download = `${filenamePrefix}_${stamp}.${format}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    pushLog(
      `ส่งออกไฟล์ .${format.toUpperCase()}`,
      `ดาวน์โหลดรายการอีเมลจำนวน ${records.length} บัญชีเรียบร้อยแล้ว`,
      'export'
    );
    showToast(`ดาวน์โหลดไฟล์ .${format.toUpperCase()} แล้ว (${records.length} รายการ)`, 'success');
  };

  // Auth handler: strictly restricted to configured account only
  const handleLogin = (username: string, password: string): string | null => {
    if (!verifyLoginCredentials(username, password)) {
      return 'ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง';
    }
    const nextProfile: UserProfile = {
      username: username.trim(),
      displayName: username.trim(),
      deviceId: getOrCreateDeviceId(),
      planLabel: '30 วัน',
      quotaLimit: LOCKED_EMAIL_COUNT,
      isGuest: false,
      signedInAt: new Date().toISOString(),
    };
    setProfile(nextProfile);
    saveProfile(nextProfile);
    setActiveTab('home');
    return null;
  };

  const handleLogout = () => {
    setProfile(null);
    saveProfile(null);
  };

  // Start locked 30-email, 30% pass-rate, 5-hour batch (NO data committed early!)
  const handleStartGenerate = () => {
    if (activeJob) {
      setGenPhase('generating');
      showToast('มีรอบที่กำลังดำเนินการอยู่ กรุณารอจนเสร็จสิ้นหรือยกเลิกก่อน', 'info');
      return;
    }

    const startNow = Date.now();
    const job = createStagedBatchJob(
      genProvider,
      genPattern,
      passwordSettings,
      emailsRef.current.map((e) => e.address),
      startNow
    );

    setActiveJob(job);
    saveActiveJob(job);
    setNowMs(startNow);
    setLastBatchRecords([]);
    setGenSummary(null);
    setGenPhase('generating');

    pushLog(
      `เริ่มรอบสร้าง ${getProviderMeta(job.provider).label}`,
      `กำลังดำเนินการจำนวน ${job.totalLocked} บัญชี`,
      'batch'
    );
    showToast('เริ่มดำเนินการสร้างอีเมลแล้ว', 'info');
  };

  const handleConfirmCancelJob = () => {
    if (!activeJob) return;
    const cancelledProvider = activeJob.provider;
    const requested = activeJob.totalLocked;

    // Strict rule: cancelling before 5h discards staged data; 0 emails released
    setActiveJob(null);
    saveActiveJob(null);
    setLastBatchRecords([]);
    setGenSummary({
      totalRequested: requested,
      succeeded: 0,
      failed: 0,
      cancelled: true,
      provider: cancelledProvider,
      batchId: 'cancelled',
    });
    setGenPhase('done');

    pushLog(
      'ยกเลิกรอบการสร้าง',
      'ยกเลิกรายการแล้ว ไม่มีการบันทึกข้อมูลในรอบนี้',
      'batch'
    );
    showToast('ยกเลิกการสร้างแล้ว', 'info');
  };

  const handleDeleteEmail = (id: string) => {
    const next = emails.filter((item) => item.id !== id);
    setEmails(next);
    emailsRef.current = next;
    saveEmails(next);
    showToast('ลบรายการอีเมลเรียบร้อยแล้ว', 'info');
  };

  const handleConfirmClear = () => {
    setEmails([]);
    emailsRef.current = [];
    saveEmails([]);
    setLastBatchRecords([]);
    pushLog('ล้างประวัติในเครื่อง', 'ลบรายการอีเมลทั้งหมดออกจากอุปกรณ์เรียบร้อยแล้ว', 'clear');
    showToast('ล้างประวัติอีเมลทั้งหมดเรียบร้อยแล้ว', 'success');
  };

  const handleSaveDisplayName = (nextName: string) => {
    if (!profile) return;
    const updated = { ...profile, displayName: nextName };
    setProfile(updated);
    saveProfile(updated);
    showToast('บันทึกชื่อผู้ใช้งานแล้ว', 'success');
  };

  const handleSavePasswordSettings = (next: PasswordSettings) => {
    setPasswordSettings(next);
    savePasswordSettings(next);
    pushLog('อัปเดตตั้งค่ารหัสผ่าน', 'บันทึกรูปแบบรหัสผ่านเริ่มต้นใหม่เรียบร้อยแล้ว', 'settings');
    showToast('บันทึกตั้งค่ารหัสผ่านแล้ว', 'success');
  };

  const handleSaveExportSettings = (next: ExportSettings) => {
    setExportSettings(next);
    saveExportSettings(next);
    pushLog('อัปเดตการส่งออกไฟล์', `ตั้งค่าเริ่มต้นเป็น .${next.defaultFormat.toUpperCase()}`, 'settings');
    showToast('บันทึกรูปแบบการส่งออกแล้ว', 'success');
  };

  const handleNavigateTab = (tab: AppTab) => {
    if (tab === 'create' && activeJob) {
      setGenPhase('generating');
    }
    setActiveTab(tab);
  };

  const handleStartCreateFromAnywhere = () => {
    if (activeJob) {
      setGenPhase('generating');
    } else {
      setGenPhase('step1');
    }
    setActiveTab('create');
  };

  if (!profile) {
    return (
      <>
        <LoginView
          onLogin={handleLogin}
          onCopyContact={(handle) => copyText(handle, `คัดลอก ${handle} แล้ว`)}
        />
        <Toast toast={toast} />
      </>
    );
  }

  const showCreateBackButton =
    activeTab === 'create' && !activeJob && (genPhase === 'step2' || genPhase === 'step3');

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-white border-r border-[#E5EAF2] z-30">
        <div className="px-6 py-5 border-b border-[#E5EAF2] flex items-center gap-3">
          <AppLogoMark size="sm" />
          <div className="min-w-0">
            <p className="text-base font-bold text-[#111827] leading-tight truncate">MailGen</p>
            <p className="text-xs text-[#6B7280] truncate">สร้างอีเมลอัตโนมัติ</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="เมนูหลัก">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`w-full h-11 px-3.5 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-[#EEF4FF] text-[#1668FA]'
                    : 'text-[#4B5563] hover:bg-[#F8FAFC] hover:text-[#111827]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon size={19} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'emails' && emails.length > 0 && (
                  <span className="text-xs font-semibold tabular-nums text-[#5B6678]">
                    {emails.length}
                  </span>
                )}
                {item.id === 'create' && activeJob && (
                  <span className="text-xs font-semibold tabular-nums text-[#D97706]">
                    {jobProgress.percent}%
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5EAF2] space-y-3">
          <div className="px-2">
            <p className="text-sm font-semibold text-[#111827] truncate">{profile.displayName}</p>
            <p className="text-xs text-[#6B7280] font-mono tabular-nums">
              Device ID: {profile.deviceId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full h-10 px-3 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-xs font-semibold text-[#374151] flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <LogOut size={15} aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Sticky Top App Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-[#E5EAF2] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            {showCreateBackButton && (
              <button
                type="button"
                onClick={() => setGenPhase(genPhase === 'step3' ? 'step2' : 'step1')}
                aria-label="ย้อนกลับขั้นตอนก่อนหน้า"
                className="w-9 h-9 -ml-1.5 rounded-xl flex items-center justify-center text-[#374151] hover:bg-[#F1F5F9] cursor-pointer shrink-0"
              >
                <ArrowLeft size={20} />
              </button>
            )}
            <h1 className="text-lg font-bold text-[#111827] truncate whitespace-nowrap">
              {TAB_TITLES[activeTab]}
            </h1>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setActiveModal('notifications')}
              aria-label="เปิดประวัติกิจกรรมล่าสุด"
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[#374151] hover:bg-[#F1F5F9] transition cursor-pointer"
            >
              <Bell size={20} strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="ออกจากระบบ"
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center text-[#374151] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition cursor-pointer"
            >
              <LogOut size={20} strokeWidth={1.9} />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 pb-24 lg:pb-10">
          {activeTab === 'home' && (
            <HomeView
              emails={emails}
              pendingCount={pendingCount}
              activeJobRemainingMs={jobProgress.remainingMs}
              activeJobProviderLabel={activeJob ? getProviderMeta(activeJob.provider).label : null}
              displayName={profile.displayName}
              onStartCreate={handleStartCreateFromAnywhere}
              onViewAll={() => handleNavigateTab('emails')}
              onCopyEmail={(addr) => copyText(addr, `คัดลอก ${addr} แล้ว`)}
            />
          )}

          {activeTab === 'create' && (
            <CreateEmailView
              phase={activeJob ? 'generating' : genPhase}
              provider={genProvider}
              pattern={genPattern}
              passwordSettings={passwordSettings}
              activeJob={activeJob}
              remainingMs={jobProgress.remainingMs}
              elapsedPercent={jobProgress.percent}
              processedCount={jobProgress.processedCount}
              summary={genSummary}
              onPhaseChange={setGenPhase}
              onProviderChange={setGenProvider}
              onPatternChange={setGenPattern}
              onStartGenerate={handleStartGenerate}
              onRequestCancelGenerate={() => setActiveModal('cancel_job')}
              onViewAllEmails={() => {
                if (!activeJob) setGenPhase('step1');
                setActiveTab('emails');
              }}
              onExportLatest={(format) =>
                downloadFile(lastBatchRecords, format, `mailgen_${genProvider}`)
              }
              onResetWizard={() => setGenPhase('step1')}
            />
          )}

          {activeTab === 'emails' && (
            <MyEmailsView
              emails={emails}
              onCopyEmail={(addr) => copyText(addr, `คัดลอก ${addr} แล้ว`)}
              onCopyPassword={(pw) => copyText(pw, 'คัดลอกรหัสผ่านแล้ว')}
              onCopyAllVisible={(visible) => {
                const content = formatExportContent(visible, 'txt', exportSettings);
                copyText(content, `คัดลอกทั้งหมด ${visible.length} รายการแล้ว`);
              }}
              onDeleteEmail={handleDeleteEmail}
              onExportVisible={(visible, format) =>
                downloadFile(visible, format, 'mailgen_emails')
              }
              onStartCreate={handleStartCreateFromAnywhere}
            />
          )}

          {activeTab === 'account' && (
            <AccountView
              profile={profile}
              emailCount={emails.length}
              passwordSettings={passwordSettings}
              exportSettings={exportSettings}
              onOpenModal={(modal) => setActiveModal(modal)}
              onLogout={handleLogout}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Navigation Bar */}
        <nav
          aria-label="แถบนำทางด้านล่าง"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-white/95 backdrop-blur-md border-t border-[#E5EAF2] grid grid-cols-4 pb-safe"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigateTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition cursor-pointer min-h-[44px] ${
                  active ? 'text-[#1668FA]' : 'text-[#5B6678]'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] rounded-b-full bg-[#1668FA]"
                    aria-hidden="true"
                  />
                )}
                <Icon size={21} strokeWidth={active ? 2.2 : 1.8} aria-hidden="true" />
                <span className="leading-none whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Modals & Toasts */}
      <SettingsModals
        activeModal={activeModal}
        displayName={profile.displayName}
        emailCount={emails.length}
        passwordSettings={passwordSettings}
        exportSettings={exportSettings}
        logs={logs}
        onClose={() => setActiveModal(null)}
        onSaveDisplayName={handleSaveDisplayName}
        onSavePasswordSettings={handleSavePasswordSettings}
        onSaveExportSettings={handleSaveExportSettings}
        onConfirmClear={handleConfirmClear}
        onConfirmCancelJob={handleConfirmCancelJob}
        onCopyContact={(handle) => copyText(handle, `คัดลอก ${handle} แล้ว`)}
      />

      <Toast toast={toast} />
    </div>
  );
}
