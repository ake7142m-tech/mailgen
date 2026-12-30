import {
  Lock,
  Circle,
  CheckCircle2,
  Download,
  FileText,
  ArrowRight,
  ArrowLeft,
  XCircle,
} from 'lucide-react';
import {
  ActiveBatchJob,
  EmailProvider,
  GenerationSummary,
  GeneratorPhase,
  NamingPattern,
  PasswordSettings,
} from '../types';
import {
  describePasswordSettings,
  formatCountdownHMS,
  formatTimeTH,
  getPatternMeta,
  getProviderMeta,
  LOCKED_EMAIL_COUNT,
  PATTERN_LIST,
  PROVIDER_LIST,
} from '../utils/emailGenerator';
import { ProviderBadgeIcon } from './ProviderIcon';

interface CreateEmailViewProps {
  phase: GeneratorPhase;
  provider: EmailProvider;
  pattern: NamingPattern;
  passwordSettings: PasswordSettings;
  activeJob: ActiveBatchJob | null;
  remainingMs: number;
  elapsedPercent: number;
  processedCount: number;
  summary: GenerationSummary | null;
  onPhaseChange: (phase: GeneratorPhase) => void;
  onProviderChange: (provider: EmailProvider) => void;
  onPatternChange: (pattern: NamingPattern) => void;
  onStartGenerate: () => void;
  onRequestCancelGenerate: () => void;
  onViewAllEmails: () => void;
  onExportLatest: (format: 'txt' | 'csv') => void;
  onResetWizard: () => void;
}

const STEP_META: Record<
  GeneratorPhase,
  { stepNum: number; label: string; filled: number }
> = {
  step1: { stepNum: 1, label: 'เลือกประเภทอีเมล', filled: 1 },
  step2: { stepNum: 2, label: 'ตั้งค่าชื่อและเงื่อนไข', filled: 2 },
  step3: { stepNum: 3, label: 'ยืนยันการสร้าง', filled: 3 },
  generating: { stepNum: 3, label: 'กำลังดำเนินการ', filled: 3 },
  done: { stepNum: 3, label: 'เสร็จสมบูรณ์', filled: 3 },
};

export function CreateEmailView({
  phase,
  provider,
  pattern,
  passwordSettings,
  activeJob,
  remainingMs,
  elapsedPercent,
  processedCount,
  summary,
  onPhaseChange,
  onProviderChange,
  onPatternChange,
  onStartGenerate,
  onRequestCancelGenerate,
  onViewAllEmails,
  onExportLatest,
  onResetWizard,
}: CreateEmailViewProps) {
  const stepInfo = STEP_META[phase];
  const providerMeta = getProviderMeta(activeJob?.provider ?? provider);
  const patternMeta = getPatternMeta(activeJob?.pattern ?? pattern);

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const clampedPercent = Math.max(0, Math.min(100, elapsedPercent));
  const ringOffset = ringCircumference * (1 - clampedPercent / 100);

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="bg-white border border-[#E5EAF2] rounded-3xl p-5 sm:p-8 shadow-[0_2px_12px_-4px_rgba(17,24,39,0.04)]">
        {/* Progress bar header (shown on steps 1–3 and generating) */}
        {phase !== 'done' && (
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs sm:text-sm mb-2.5">
              <span className="font-semibold text-[#111827] tabular-nums">
                ขั้นตอนที่ {stepInfo.stepNum} จาก 3
              </span>
              <span className="text-[#5B6678]">{stepInfo.label}</span>
            </div>
            <div className="grid grid-cols-3 gap-2" aria-hidden="true">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors duration-200 ${
                    idx <= stepInfo.filled ? 'bg-[#1668FA]' : 'bg-[#E8EDF5]'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {/* STEP 1: Select Provider */}
        {phase === 'step1' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] leading-snug">
                เลือกประเภทอีเมลที่ต้องการสร้าง
              </h2>
              <p className="text-sm text-[#5B6678] mt-1.5 leading-relaxed">
                ระบบจะล็อกนามสกุลอีเมลให้ตรงกับประเภทที่คุณเลือกอัตโนมัติ
              </p>
            </div>

            <div role="radiogroup" aria-label="ประเภทอีเมล" className="space-y-3.5">
              {PROVIDER_LIST.map((item) => {
                const selected = provider === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onProviderChange(item.id)}
                    className={`w-full text-left rounded-2xl p-4 sm:p-5 border transition flex items-start justify-between gap-4 cursor-pointer min-h-[84px] ${
                      selected
                        ? 'bg-[#EEF4FF] border-[#1668FA] ring-1 ring-[#1668FA]/20'
                        : 'bg-white border-[#E5EAF2] hover:border-[#C5D1E3] hover:bg-[#FAFBFD]'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <p
                        className={`text-lg font-bold leading-none ${
                          selected ? 'text-[#0F49B5]' : 'text-[#111827]'
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="font-mono text-sm text-[#374151]">{item.domain}</p>
                      <p className="text-sm text-[#5B6678] leading-relaxed">{item.description}</p>
                    </div>
                    <span className="mt-0.5 shrink-0" aria-hidden="true">
                      {selected ? (
                        <CheckCircle2 size={24} className="text-[#1668FA]" strokeWidth={2.2} />
                      ) : (
                        <Circle size={24} className="text-[#CBD5E1]" strokeWidth={1.8} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onPhaseChange('step2')}
                className="w-full h-12 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] active:scale-[0.99] text-white text-sm sm:text-base font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>ถัดไป</span>
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Pattern & Locked Batch Rules */}
        {phase === 'step2' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] leading-snug">
                ตั้งค่าชื่อและเงื่อนไขการสร้าง
              </h2>
              <p className="text-sm text-[#5B6678] mt-1.5">
                เลือกรูปแบบชื่ออีเมล ระบบล็อกจำนวนและระยะเวลาต่อรอบอัตโนมัติ
              </p>
            </div>

            <div className="space-y-3">
              <p className="text-sm font-semibold text-[#111827]">รูปแบบชื่ออีเมล</p>
              <div role="radiogroup" aria-label="รูปแบบชื่ออีเมล" className="space-y-3">
                {PATTERN_LIST.map((item) => {
                  const selected = pattern === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onPatternChange(item.id)}
                      className={`w-full text-left rounded-2xl p-4 border transition flex items-center justify-between gap-4 cursor-pointer min-h-[72px] ${
                        selected
                          ? 'bg-[#EEF4FF] border-[#1668FA] ring-1 ring-[#1668FA]/20'
                          : 'bg-white border-[#E5EAF2] hover:border-[#C5D1E3] hover:bg-[#FAFBFD]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p
                          className={`text-base font-semibold ${
                            selected ? 'text-[#0F49B5]' : 'text-[#111827]'
                          }`}
                        >
                          {item.label}
                        </p>
                        <p className="text-sm text-[#5B6678] mt-0.5">{item.example}</p>
                      </div>
                      <span className="shrink-0" aria-hidden="true">
                        {selected ? (
                          <CheckCircle2 size={22} className="text-[#1668FA]" strokeWidth={2.2} />
                        ) : (
                          <Circle size={22} className="text-[#CBD5E1]" strokeWidth={1.8} />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Locked 30-email quantity */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold text-[#111827]">จำนวนที่ต้องการสร้าง</p>
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5B6678]">
                  <Lock size={13} aria-hidden="true" />
                  <span>ล็อกค่าคงที่</span>
                </span>
              </div>

              <div className="rounded-2xl border border-[#D8E5FD] bg-[#EEF4FF] p-4 sm:p-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-white border border-[#D8E5FD] text-[#1668FA] flex items-center justify-center shrink-0">
                    <Lock size={19} aria-hidden="true" />
                  </div>
                  <div>
                    <p
                      data-testid="locked-count-value"
                      className="text-lg font-bold text-[#0F49B5] tabular-nums leading-tight"
                    >
                      {LOCKED_EMAIL_COUNT} บัญชี / ครั้ง
                    </p>
                    <p className="text-xs text-[#374151] mt-0.5">
                      ไม่สามารถปรับเพิ่มหรือลดจำนวนได้
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => onPhaseChange('step1')}
                className="h-12 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-[#111827] text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer order-2 sm:order-1"
              >
                <ArrowLeft size={17} aria-hidden="true" />
                <span>ย้อนกลับ</span>
              </button>
              <button
                type="button"
                onClick={() => onPhaseChange('step3')}
                className="h-12 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-white text-sm sm:text-base font-semibold transition flex items-center justify-center gap-2 cursor-pointer order-1 sm:order-2"
              >
                <span>ตรวจสอบข้อมูล</span>
                <ArrowRight size={17} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Confirm & Review */}
        {phase === 'step3' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827] leading-snug">
                ตรวจสอบและยืนยันข้อมูล
              </h2>
              <p className="text-sm text-[#5B6678] mt-1.5 leading-relaxed">
                โปรดตรวจสอบเงื่อนไขและรายละเอียดก่อนเริ่มกระบวนการสร้างอีเมล
              </p>
            </div>

            <dl className="bg-[#F8FAFC] border border-[#E5EAF2] rounded-2xl divide-y divide-[#E5EAF2]">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <dt className="text-xs sm:text-sm text-[#5B6678]">ประเภทอีเมล</dt>
                <dd className="text-sm sm:text-base font-semibold text-[#111827] flex items-center gap-2">
                  <ProviderBadgeIcon provider={provider} size={17} />
                  <span>
                    {providerMeta.label} ({providerMeta.domain})
                  </span>
                </dd>
              </div>
              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <dt className="text-xs sm:text-sm text-[#5B6678]">รูปแบบชื่อ</dt>
                <dd className="text-sm sm:text-base font-semibold text-[#111827] sm:text-right">
                  {patternMeta.label}
                  <span className="block sm:inline sm:ml-1.5 text-xs font-normal text-[#5B6678]">
                    ({patternMeta.example})
                  </span>
                </dd>
              </div>
              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <dt className="text-xs sm:text-sm text-[#5B6678]">จำนวนที่สร้าง</dt>
                <dd className="text-sm sm:text-base font-bold text-[#1668FA] tabular-nums inline-flex items-center gap-1.5">
                  <Lock size={14} aria-hidden="true" />
                  <span>{LOCKED_EMAIL_COUNT} บัญชี</span>
                </dd>
              </div>
              <div className="p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <dt className="text-xs sm:text-sm text-[#5B6678]">รหัสผ่าน</dt>
                <dd className="text-sm sm:text-base font-medium text-[#111827] sm:text-right">
                  {describePasswordSettings(passwordSettings)}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <button
                type="button"
                onClick={onStartGenerate}
                className="w-full h-12 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] active:scale-[0.99] text-white text-sm sm:text-base font-semibold transition cursor-pointer shadow-[0_6px_16px_-6px_rgba(22,104,250,0.45)] tabular-nums"
              >
                เริ่มสร้างอีเมลทันที ({LOCKED_EMAIL_COUNT})
              </button>
              <button
                type="button"
                onClick={() => onPhaseChange('step2')}
                className="w-full h-12 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-[#111827] text-sm font-semibold transition cursor-pointer"
              >
                ย้อนกลับไปแก้ไข
              </button>
            </div>
          </div>
        )}

        {/* GENERATING: 5-Hour Locked Countdown Screen (NO data sent before completion) */}
        {phase === 'generating' && activeJob && (
          <div className="py-5 sm:py-7 text-center space-y-6">
            <div className="relative w-36 h-36 mx-auto flex items-center justify-center">
              <svg
                className="w-36 h-36 -rotate-90"
                viewBox="0 0 132 132"
                aria-hidden="true"
              >
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="#E5EAF2"
                  strokeWidth="10"
                />
                <circle
                  cx="66"
                  cy="66"
                  r={ringRadius}
                  fill="none"
                  stroke="#1668FA"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span
                  data-testid="generation-percent"
                  className="text-3xl font-bold text-[#1668FA] tabular-nums leading-none"
                >
                  {clampedPercent}%
                </span>
                <span className="text-[11px] text-[#5B6678] mt-1 tabular-nums">
                  {processedCount}/{activeJob.totalLocked}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold text-[#111827]">
                กำลังดำเนินการสร้างอีเมล...
              </h2>
              <p
                data-testid="batch-countdown"
                className="font-mono text-2xl sm:text-3xl font-bold text-[#111827] tabular-nums tracking-tight"
              >
                {formatCountdownHMS(remainingMs)}
              </p>
              <p className="text-xs sm:text-sm text-[#5B6678] tabular-nums">
                {providerMeta.label} · {activeJob.totalLocked} บัญชี · เสร็จสิ้นเวลา{' '}
                {formatTimeTH(activeJob.endsAt)} น.
              </p>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E5EAF2] rounded-2xl p-3.5 max-w-md mx-auto text-xs sm:text-sm text-[#5B6678]">
              สามารถปิดหน้าจอหรือสลับไปแท็บอื่นได้ ระบบจะดำเนินการต่ออัตโนมัติ
            </div>

            <button
              type="button"
              onClick={onRequestCancelGenerate}
              className="w-full max-w-md h-12 rounded-xl border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#DC2626] text-sm font-semibold transition cursor-pointer mx-auto"
            >
              ยกเลิกการสร้าง
            </button>
          </div>
        )}

        {/* DONE: Completion Screen */}
        {phase === 'done' && summary && (
          <div className="py-6 sm:py-8 text-center space-y-6">
            <div
              className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto ${
                summary.cancelled ? 'bg-[#FEE2E2]' : 'bg-[#DCFCE7]'
              }`}
            >
              <div
                className={`w-14 h-14 rounded-full text-white flex items-center justify-center shadow-md ${
                  summary.cancelled ? 'bg-[#DC2626]' : 'bg-[#16A34A]'
                }`}
              >
                {summary.cancelled ? (
                  <XCircle size={32} strokeWidth={2.4} aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={32} strokeWidth={2.4} aria-hidden="true" />
                )}
              </div>
            </div>

            <div>
              <h2 className="text-2xl font-bold text-[#111827]">
                {summary.cancelled ? 'ยกเลิกการสร้างแล้ว' : 'สร้างอีเมลเสร็จสมบูรณ์!'}
              </h2>
              <p className="text-sm text-[#5B6678] mt-1.5 leading-relaxed tabular-nums">
                {summary.cancelled
                  ? 'ยกเลิกรายการแล้ว ไม่มีการบันทึกข้อมูลในรอบนี้'
                  : `ดำเนินการเสร็จสิ้นแล้ว จำนวน ${summary.succeeded} จาก ${summary.totalRequested} บัญชี`}
              </p>
            </div>

            <div className="bg-[#EEF4FF] border border-[#D8E5FD] rounded-2xl p-4 max-w-sm mx-auto space-y-1.5">
              <p className="text-sm font-bold text-[#1668FA] tabular-nums">
                {summary.cancelled
                  ? 'บันทึกข้อมูล 0 บัญชี'
                  : `สำเร็จ ${summary.succeeded} · ล้มเหลว ${summary.failed}`}
              </p>
              {!summary.cancelled && (
                <p className="text-xs text-[#4B5563] inline-flex items-center justify-center gap-1.5">
                  <FileText size={13} aria-hidden="true" />
                  <span>บันทึกใน &ldquo;อีเมลของฉัน&rdquo; แล้ว</span>
                </p>
              )}
            </div>

            <div className="space-y-3 max-w-sm mx-auto">
              <button
                type="button"
                onClick={onViewAllEmails}
                className="w-full h-12 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-white text-sm sm:text-base font-semibold transition cursor-pointer"
              >
                ดูรายการอีเมลทั้งหมด
              </button>
              {!summary.cancelled && summary.succeeded > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => onExportLatest('txt')}
                    className="w-full h-12 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-[#111827] text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Download size={17} aria-hidden="true" />
                    <span>ดาวน์โหลดไฟล์ (.TXT)</span>
                  </button>
                  <div className="flex items-center justify-center gap-4 pt-1 text-sm">
                    <button
                      type="button"
                      onClick={() => onExportLatest('csv')}
                      className="text-[#1668FA] hover:underline font-medium cursor-pointer"
                    >
                      ดาวน์โหลด .CSV
                    </button>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={onResetWizard}
                      className="text-[#5B6678] hover:text-[#111827] font-medium cursor-pointer"
                    >
                      สร้างรอบใหม่
                    </button>
                  </div>
                </>
              )}
              {summary.cancelled && (
                <button
                  type="button"
                  onClick={onResetWizard}
                  className="w-full h-12 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-[#111827] text-sm font-semibold transition cursor-pointer"
                >
                  เริ่มตั้งค่าสร้างรอบใหม่
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
