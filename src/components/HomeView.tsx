import { PlusCircle, ChevronRight, Copy, CheckCircle2, Mail, Clock } from 'lucide-react';
import { EmailRecord } from '../types';
import {
  countEmailsByProvider,
  formatCountdownHMS,
  formatTimeTH,
  getProviderMeta,
} from '../utils/emailGenerator';

interface HomeViewProps {
  emails: EmailRecord[];
  pendingCount: number;
  activeJobRemainingMs: number;
  activeJobProviderLabel: string | null;
  displayName: string;
  onStartCreate: () => void;
  onViewAll: () => void;
  onCopyEmail: (address: string) => void;
}

export function HomeView({
  emails,
  pendingCount,
  activeJobRemainingMs,
  activeJobProviderLabel,
  displayName,
  onStartCreate,
  onViewAll,
  onCopyEmail,
}: HomeViewProps) {
  const counts = countEmailsByProvider(emails);
  const recentEmails = emails.slice(0, 4);
  const totalWithPending = counts.all + pendingCount;
  const hasActiveJob = pendingCount > 0;

  const providerSummary = [
    { id: 'gmail' as const, label: 'Gmail', domain: '@gmail.com', count: counts.gmail, bar: 'bg-[#1668FA]' },
    { id: 'outlook' as const, label: 'Outlook', domain: '@outlook.com', count: counts.outlook, bar: 'bg-[#0284C7]' },
    { id: 'yahoo' as const, label: 'Yahoo', domain: '@yahoo.com', count: counts.yahoo, bar: 'bg-[#6D28D9]' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* Main greeting & stat summary card */}
        <section className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-[#E5EAF2] rounded-3xl p-5 sm:p-7 shadow-[0_2px_10px_-4px_rgba(17,24,39,0.04)]">
            <h2 className="text-xl sm:text-2xl font-bold text-[#111827] leading-snug text-balance">
              สวัสดีครับ{displayName && displayName !== 'ผู้ใช้งานทั่วไป' ? ` คุณ${displayName}` : ''} พร้อมจัดการอีเมลหรือยัง
            </h2>
            <p className="text-sm text-[#5B6678] mt-1.5">
              สรุปภาพรวมการสร้างอีเมลของคุณในเครื่องนี้
            </p>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 mt-6">
              <div className="bg-[#F8FAFC] border border-[#E5EAF2] rounded-2xl px-2 py-3.5 sm:p-4 text-center flex flex-col justify-between min-h-[96px] sm:min-h-[104px]">
                <span className="text-[12px] sm:text-sm font-medium text-[#5B6678] leading-snug whitespace-nowrap">
                  สำเร็จแล้ว
                </span>
                <span
                  data-testid="stat-success"
                  className="text-2xl sm:text-3xl font-bold text-[#16A34A] tabular-nums mt-1.5"
                >
                  {counts.success}
                </span>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E5EAF2] rounded-2xl px-2 py-3.5 sm:p-4 text-center flex flex-col justify-between min-h-[96px] sm:min-h-[104px]">
                <span className="text-[12px] sm:text-sm font-medium text-[#5B6678] leading-snug whitespace-nowrap">
                  รอดำเนินการ
                </span>
                <span
                  data-testid="stat-pending"
                  className="text-2xl sm:text-3xl font-bold text-[#D97706] tabular-nums mt-1.5"
                >
                  {pendingCount}
                </span>
              </div>

              <div className="bg-[#F8FAFC] border border-[#E5EAF2] rounded-2xl px-2 py-3.5 sm:p-4 text-center flex flex-col justify-between min-h-[96px] sm:min-h-[104px]">
                <span className="text-[12px] sm:text-sm font-medium text-[#5B6678] leading-snug whitespace-nowrap">
                  ทั้งหมด
                </span>
                <span
                  data-testid="stat-total"
                  className="text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums mt-1.5"
                >
                  {totalWithPending}
                </span>
              </div>
            </div>

            {hasActiveJob && (
              <div className="mt-4 rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] px-4 py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clock size={17} className="text-[#D97706] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-[#92400E] truncate">
                      กำลังสร้าง {activeJobProviderLabel ?? ''} ({pendingCount} บัญชี)
                    </p>
                    <p className="text-[11px] sm:text-xs text-[#78350F] tabular-nums">
                      เหลือเวลา {formatCountdownHMS(activeJobRemainingMs)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onStartCreate}
              className="mt-5 w-full h-13 rounded-2xl bg-[#1668FA] hover:bg-[#1254D1] active:scale-[0.99] text-white text-base font-semibold transition flex items-center justify-center gap-2.5 cursor-pointer shadow-[0_8px_20px_-8px_rgba(22,104,250,0.5)]"
            >
              {hasActiveJob ? (
                <>
                  <Clock size={19} strokeWidth={2.2} aria-hidden="true" />
                  <span>ดูสถานะการสร้าง ({formatCountdownHMS(activeJobRemainingMs)})</span>
                </>
              ) : (
                <>
                  <PlusCircle size={20} strokeWidth={2.2} aria-hidden="true" />
                  <span>เริ่มสร้างอีเมล</span>
                </>
              )}
            </button>
          </div>

          {/* Desktop breakdown panel */}
          <div className="hidden lg:block bg-white border border-[#E5EAF2] rounded-3xl p-6 shadow-[0_2px_10px_-4px_rgba(17,24,39,0.04)]">
            <h3 className="text-base font-semibold text-[#111827] mb-4">
              สัดส่วนตามผู้ให้บริการ
            </h3>
            <div className="space-y-4">
              {providerSummary.map((item) => {
                const ratio = counts.all > 0 ? Math.round((item.count / counts.all) * 100) : 0;
                return (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium text-[#111827]">
                        {item.label}{' '}
                        <span className="font-mono text-xs text-[#6B7280]">{item.domain}</span>
                      </span>
                      <span className="text-[#5B6678] tabular-nums">
                        {item.count} บัญชี · {ratio}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EEF2F7] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.bar} transition-[width] duration-300`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Recent emails section */}
        <section className="lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between px-0.5">
            <h3 className="text-lg font-bold text-[#111827]">อีเมลล่าสุด</h3>
            <button
              type="button"
              onClick={onViewAll}
              className="inline-flex items-center gap-0.5 text-sm font-semibold text-[#1668FA] hover:text-[#1254D1] whitespace-nowrap shrink-0 min-h-[40px] px-1 cursor-pointer"
            >
              <span className="tabular-nums">ดูทั้งหมด ({counts.all})</span>
              <ChevronRight size={17} aria-hidden="true" />
            </button>
          </div>

          {recentEmails.length === 0 ? (
            <div className="bg-white border border-[#E5EAF2] rounded-3xl p-8 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#EEF4FF] text-[#1668FA] flex items-center justify-center mx-auto mb-3">
                <Mail size={22} aria-hidden="true" />
              </div>
              <p className="text-base font-semibold text-[#111827]">ยังไม่มีอีเมลที่สร้างไว้</p>
              <p className="text-sm text-[#5B6678] mt-1">
                กดปุ่ม &ldquo;เริ่มสร้างอีเมล&rdquo; เพื่อสร้างรายการแรกในเครื่องนี้
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentEmails.map((email, idx) => {
                const provider = getProviderMeta(email.provider);
                return (
                  <div
                    key={email.id}
                    className={`bg-white border border-[#E5EAF2] rounded-2xl p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(17,24,39,0.03)] ${
                      idx > 0 ? 'hidden lg:block' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs text-[#5B6678] flex-wrap">
                      <span className="font-medium text-[#374151]">{provider.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTimeTH(email.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        สำเร็จ
                      </span>
                    </div>

                    <p className="font-mono text-base sm:text-[17px] font-medium text-[#111827] mt-2 truncate">
                      {email.address}
                    </p>

                    <button
                      type="button"
                      onClick={() => onCopyEmail(email.address)}
                      className="mt-3.5 w-full h-11 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] hover:border-[#CFD8E6] active:scale-[0.99] text-sm font-medium text-[#111827] transition flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Copy size={16} className="text-[#4B5563]" aria-hidden="true" />
                      <span>คัดลอกอีเมล</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
