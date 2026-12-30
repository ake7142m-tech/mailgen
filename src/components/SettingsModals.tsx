import React, { useEffect, useState } from 'react';
import {
  X,
  RefreshCw,
  AlertTriangle,
  HelpCircle,
  ShieldCheck,
  Bell,
  Copy,
  MessageCircle,
} from 'lucide-react';
import {
  ActivityLog,
  ExportDelimiter,
  ExportFormat,
  ExportSettings,
  PasswordSettings,
} from '../types';
import { formatTimeTH, generatePassword } from '../utils/emailGenerator';
import { CONTACT_HANDLE } from '../utils/auth';

export type ActiveModalType =
  | null
  | 'profile'
  | 'password'
  | 'export'
  | 'clear'
  | 'cancel_job'
  | 'help'
  | 'terms'
  | 'notifications';

interface SettingsModalsProps {
  activeModal: ActiveModalType;
  displayName: string;
  emailCount: number;
  passwordSettings: PasswordSettings;
  exportSettings: ExportSettings;
  logs: ActivityLog[];
  onClose: () => void;
  onSaveDisplayName: (name: string) => void;
  onSavePasswordSettings: (settings: PasswordSettings) => void;
  onSaveExportSettings: (settings: ExportSettings) => void;
  onConfirmClear: () => void;
  onConfirmCancelJob: () => void;
  onCopyContact: (handle: string) => void;
}

export function SettingsModals({
  activeModal,
  displayName,
  emailCount,
  passwordSettings,
  exportSettings,
  logs,
  onClose,
  onSaveDisplayName,
  onSavePasswordSettings,
  onSaveExportSettings,
  onConfirmClear,
  onConfirmCancelJob,
  onCopyContact,
}: SettingsModalsProps) {
  const [nameDraft, setNameDraft] = useState(displayName);
  const [pwDraft, setPwDraft] = useState<PasswordSettings>(passwordSettings);
  const [pwPreview, setPwPreview] = useState(() => generatePassword(passwordSettings));
  const [expDraft, setExpDraft] = useState<ExportSettings>(exportSettings);

  useEffect(() => {
    if (activeModal === 'profile') setNameDraft(displayName);
    if (activeModal === 'password') {
      setPwDraft(passwordSettings);
      setPwPreview(generatePassword(passwordSettings));
    }
    if (activeModal === 'export') setExpDraft(exportSettings);
  }, [activeModal, displayName, passwordSettings, exportSettings]);

  if (!activeModal) return null;

  const updatePwDraft = (patch: Partial<PasswordSettings>) => {
    setPwDraft((prev) => {
      const next = { ...prev, ...patch };
      setPwPreview(generatePassword(next));
      return next;
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#111827]/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl border border-[#E5EAF2] shadow-2xl overflow-hidden animate-fade-in max-h-[88vh] flex flex-col">
        {/* Mobile drag handle */}
        <div className="sm:hidden pt-3 flex justify-center">
          <div className="w-10 h-1 bg-[#D1D5DB] rounded-full" />
        </div>

        {/* Profile Edit */}
        {activeModal === 'profile' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveDisplayName(nameDraft.trim() || 'ผู้ใช้งานทั่วไป');
              onClose();
            }}
            className="flex flex-col"
          >
            <ModalHeader title="แก้ไขชื่อที่แสดง" onClose={onClose} />
            <div className="p-5 sm:p-6 space-y-4">
              <div>
                <label htmlFor="profile-name-input" className="block text-sm font-medium text-[#374151] mb-1.5">
                  ชื่อที่แสดงในแอป
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={40}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D7DFEA] text-sm focus:outline-none focus:border-[#1668FA] focus:ring-2 focus:ring-[#1668FA]/15"
                />
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#E5EAF2] text-sm font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="h-11 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-sm font-semibold text-white cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Password Settings */}
        {activeModal === 'password' && (
          <div className="flex flex-col overflow-hidden">
            <ModalHeader title="ตั้งค่ารหัสผ่านเริ่มต้น" onClose={onClose} />
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-2 gap-2 p-1 bg-[#F1F5F9] rounded-xl">
                <button
                  type="button"
                  onClick={() => updatePwDraft({ mode: 'random' })}
                  className={`h-9 rounded-lg text-sm font-medium transition cursor-pointer ${
                    pwDraft.mode === 'random'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#5B6678]'
                  }`}
                >
                  สุ่มอัตโนมัติ
                </button>
                <button
                  type="button"
                  onClick={() => updatePwDraft({ mode: 'custom' })}
                  className={`h-9 rounded-lg text-sm font-medium transition cursor-pointer ${
                    pwDraft.mode === 'custom'
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#5B6678]'
                  }`}
                >
                  กำหนดเอง
                </button>
              </div>

              {pwDraft.mode === 'custom' ? (
                <div>
                  <label htmlFor="custom-pw-input" className="block text-sm font-medium text-[#374151] mb-1.5">
                    รหัสผ่านที่ต้องการใช้ทุกบัญชี
                  </label>
                  <input
                    id="custom-pw-input"
                    type="text"
                    value={pwDraft.customPassword}
                    onChange={(e) => updatePwDraft({ customPassword: e.target.value })}
                    placeholder="เช่น TestPass@2026"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D7DFEA] font-mono text-sm focus:outline-none focus:border-[#1668FA] focus:ring-2 focus:ring-[#1668FA]/15"
                  />
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label htmlFor="pw-length-range" className="text-sm font-medium text-[#374151]">
                        ความยาวรหัสผ่าน
                      </label>
                      <span className="font-mono text-sm font-semibold text-[#1668FA] tabular-nums">
                        {pwDraft.length} ตัว
                      </span>
                    </div>
                    <input
                      id="pw-length-range"
                      type="range"
                      min={8}
                      max={24}
                      value={pwDraft.length}
                      onChange={(e) => updatePwDraft({ length: Number(e.target.value) })}
                      className="w-full accent-[#1668FA]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { key: 'includeUppercase' as const, label: 'ตัวพิมพ์ใหญ่ (A–Z)' },
                      { key: 'includeLowercase' as const, label: 'ตัวพิมพ์เล็ก (a–z)' },
                      { key: 'includeNumbers' as const, label: 'ตัวเลข (0–9)' },
                      { key: 'includeSymbols' as const, label: 'สัญลักษณ์ (!@#$)' },
                    ].map((opt) => (
                      <label
                        key={opt.key}
                        className="flex items-center gap-2 p-2.5 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] text-xs sm:text-sm text-[#111827] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={pwDraft[opt.key]}
                          onChange={(e) => updatePwDraft({ [opt.key]: e.target.checked })}
                          className="accent-[#1668FA] w-4 h-4 rounded"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-[#EEF4FF] border border-[#D8E5FD] rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-[#5B6678]">ตัวอย่างรหัสผ่าน</p>
                  <p className="font-mono text-sm font-semibold text-[#111827] truncate mt-0.5">
                    {pwPreview}
                  </p>
                </div>
                {pwDraft.mode === 'random' && (
                  <button
                    type="button"
                    onClick={() => setPwPreview(generatePassword(pwDraft))}
                    aria-label="สุ่มตัวอย่างรหัสผ่านใหม่"
                    className="w-9 h-9 rounded-lg bg-white border border-[#D8E5FD] text-[#1668FA] flex items-center justify-center shrink-0 cursor-pointer hover:bg-[#F8FAFC]"
                  >
                    <RefreshCw size={15} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#E5EAF2] text-sm font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSavePasswordSettings(pwDraft);
                    onClose();
                  }}
                  className="h-11 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-sm font-semibold text-white cursor-pointer"
                >
                  บันทึกการตั้งค่า
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Export Settings */}
        {activeModal === 'export' && (
          <div className="flex flex-col overflow-hidden">
            <ModalHeader title="รูปแบบการส่งออกไฟล์" onClose={onClose} />
            <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
              <div className="space-y-2">
                <p className="text-sm font-medium text-[#374151]">นามสกุลไฟล์เริ่มต้น</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {(['txt', 'csv'] as ExportFormat[]).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setExpDraft((prev) => ({ ...prev, defaultFormat: fmt }))}
                      className={`h-11 rounded-xl border text-sm font-semibold transition cursor-pointer ${
                        expDraft.defaultFormat === fmt
                          ? 'bg-[#EEF4FF] border-[#1668FA] text-[#1668FA]'
                          : 'bg-white border-[#E5EAF2] text-[#374151]'
                      }`}
                    >
                      .{fmt.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium text-[#374151]">ตัวคั่นข้อมูลสำหรับ .TXT</p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { value: ':' as ExportDelimiter, label: ':' },
                    { value: ',' as ExportDelimiter, label: ',' },
                    { value: '|' as ExportDelimiter, label: '|' },
                    { value: '\t' as ExportDelimiter, label: 'Tab' },
                  ].map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setExpDraft((prev) => ({ ...prev, delimiter: d.value }))}
                      className={`h-10 rounded-xl border text-sm font-mono font-medium cursor-pointer ${
                        expDraft.delimiter === d.value
                          ? 'bg-[#1668FA] border-[#1668FA] text-white'
                          : 'bg-white border-[#E5EAF2] text-[#374151]'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <label className="flex items-center justify-between p-3 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] cursor-pointer">
                  <span className="text-sm text-[#111827]">รวมรหัสผ่านในไฟล์</span>
                  <input
                    type="checkbox"
                    checked={expDraft.includePassword}
                    onChange={(e) =>
                      setExpDraft((prev) => ({ ...prev, includePassword: e.target.checked }))
                    }
                    className="accent-[#1668FA] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] cursor-pointer">
                  <span className="text-sm text-[#111827]">รวมชื่อผู้ให้บริการและวันที่</span>
                  <input
                    type="checkbox"
                    checked={expDraft.includeProvider}
                    onChange={(e) =>
                      setExpDraft((prev) => ({ ...prev, includeProvider: e.target.checked }))
                    }
                    className="accent-[#1668FA] w-4 h-4"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 rounded-xl border border-[#E5EAF2] text-sm font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
                >
                  ยกเลิก
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSaveExportSettings(expDraft);
                    onClose();
                  }}
                  className="h-11 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-sm font-semibold text-white cursor-pointer"
                >
                  บันทึก
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Clear History Confirmation */}
        {activeModal === 'clear' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertTriangle size={28} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#111827]">ยืนยันการล้างประวัติ?</h3>
              <p className="text-sm text-[#5B6678] mt-1.5 leading-relaxed">
                รายการอีเมลที่บันทึกไว้ในเครื่องจำนวน <strong className="text-[#111827] tabular-nums">{emailCount}</strong> บัญชีจะถูกลบออกทั้งหมดและไม่สามารถกู้คืนได้
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-[#E5EAF2] text-sm font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirmClear();
                  onClose();
                }}
                className="h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-sm font-semibold text-white cursor-pointer"
              >
                ล้างข้อมูลทั้งหมด
              </button>
            </div>
          </div>
        )}

        {/* Cancel Active 5-Hour Job Confirmation */}
        {activeModal === 'cancel_job' && (
          <div className="p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-full bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center mx-auto">
              <AlertTriangle size={28} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[#111827]">ยืนยันการยกเลิกรอบนี้?</h3>
              <p className="text-sm text-[#5B6678] mt-1.5 leading-relaxed">
                หากยกเลิกตอนนี้ รายการที่กำลังดำเนินการจะถูกยกเลิกและไม่มีการบันทึกข้อมูลในรอบนี้
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-[#E5EAF2] text-sm font-semibold text-[#374151] hover:bg-[#F8FAFC] cursor-pointer"
              >
                ดำเนินการต่อ
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirmCancelJob();
                  onClose();
                }}
                className="h-11 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-sm font-semibold text-white cursor-pointer"
              >
                ยืนยันยกเลิก
              </button>
            </div>
          </div>
        )}

        {/* Help / Support */}
        {activeModal === 'help' && (
          <div className="flex flex-col overflow-hidden">
            <ModalHeader title="ติดต่อแอดมิน / ช่วยเหลือ" onClose={onClose} />
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto text-sm text-[#374151] leading-relaxed">
              <div className="rounded-2xl border border-[#D8E5FD] bg-[#EEF4FF] p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <MessageCircle size={20} className="text-[#1668FA] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="text-xs text-[#4B5563]">ช่องทางติดต่อแอดมิน</p>
                    <p className="font-mono text-base font-bold text-[#0F49B5] truncate">
                      {CONTACT_HANDLE}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onCopyContact(CONTACT_HANDLE)}
                  className="h-9 px-3 rounded-lg bg-white border border-[#D8E5FD] hover:bg-[#F8FAFC] text-xs font-semibold text-[#1668FA] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition"
                >
                  <Copy size={13} aria-hidden="true" />
                  <span>คัดลอก</span>
                </button>
              </div>
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                <HelpCircle size={18} className="text-[#1668FA] mt-0.5 shrink-0" aria-hidden="true" />
                <p className="text-[#374151]">
                  ข้อมูลอีเมลและรหัสผ่านทั้งหมดถูกจัดเก็บไว้ในเบราว์เซอร์บนอุปกรณ์นี้เท่านั้น
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <p className="font-semibold text-[#111827]">จำนวนการสร้างต่อรอบเป็นเท่าไร?</p>
                  <p className="text-[#5B6678] mt-0.5">
                    ระบบกำหนดจำนวนการสร้างไว้ที่ 30 บัญชีต่อรอบ
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-[#111827]">ไฟล์ที่ส่งออกเปิดด้วยโปรแกรมอะไรได้บ้าง?</p>
                  <p className="text-[#5B6678] mt-0.5">ไฟล์ .TXT เปิดด้วย Notepad/TextEdit ส่วนไฟล์ .CSV เปิดด้วย Excel หรือ Google Sheets ได้ทันที</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl bg-[#1668FA] text-white text-sm font-semibold cursor-pointer"
              >
                ปิดหน้าต่าง
              </button>
            </div>
          </div>
        )}

        {/* Terms & Privacy */}
        {activeModal === 'terms' && (
          <div className="flex flex-col overflow-hidden">
            <ModalHeader title="เงื่อนไขการใช้งานและนโยบาย" onClose={onClose} />
            <div className="p-5 sm:p-6 space-y-4 overflow-y-auto text-sm text-[#374151] leading-relaxed">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#E5EAF2]">
                <ShieldCheck size={18} className="text-[#16A34A] mt-0.5 shrink-0" aria-hidden="true" />
                <p>
                  แอปนี้เป็นเครื่องมือจัดเตรียมและสุ่มชื่ออีเมลตัวอย่าง <strong>ภายในเครื่องของคุณ</strong> เพื่อใช้สำหรับการทดสอบระบบ จัดระเบียบรายการ หรือวางแผนบัญชี
                </p>
              </div>
              <ul className="space-y-2 text-[#5B6678] list-disc pl-5">
                <li>ระบบไม่ได้ลงทะเบียนบัญชีจริงกับเซิร์ฟเวอร์ของ Google, Microsoft หรือ Yahoo</li>
                <li>ข้อมูลทั้งหมดเก็บไว้ใน localStorage ของอุปกรณ์นี้ ไม่มีการส่งไปยังเซิร์ฟเวอร์ภายนอก</li>
                <li>สามารถลบข้อมูลทั้งหมดได้ทุกเมื่อจากเมนู &ldquo;ล้างประวัติอีเมลในเครื่อง&rdquo;</li>
              </ul>
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl bg-[#1668FA] text-white text-sm font-semibold cursor-pointer"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        )}

        {/* Activity Notifications */}
        {activeModal === 'notifications' && (
          <div className="flex flex-col overflow-hidden">
            <ModalHeader title="ประวัติกิจกรรมล่าสุด" onClose={onClose} />
            <div className="p-5 sm:p-6 overflow-y-auto space-y-3">
              {logs.length === 0 ? (
                <div className="py-8 text-center text-[#5B6678]">
                  <Bell size={24} className="mx-auto mb-2 text-[#9CA3AF]" aria-hidden="true" />
                  <p className="text-sm">ยังไม่มีกิจกรรมล่าสุด</p>
                </div>
              ) : (
                logs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#111827]">{log.title}</p>
                      <span className="font-mono text-xs text-[#6B7280] tabular-nums shrink-0">
                        {formatTimeTH(log.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#5B6678] leading-relaxed">{log.detail}</p>
                  </div>
                ))
              )}
              <button
                type="button"
                onClick={onClose}
                className="w-full h-11 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#111827] cursor-pointer mt-2"
              >
                ปิด
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function ModalHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="px-5 sm:px-6 py-4 border-b border-[#E5EAF2] flex items-center justify-between gap-3 shrink-0">
      <h3 className="text-base sm:text-lg font-bold text-[#111827]">{title}</h3>
      <button
        type="button"
        onClick={onClose}
        aria-label="ปิดหน้าต่าง"
        className="w-9 h-9 rounded-xl flex items-center justify-center text-[#6B7280] hover:text-[#111827] hover:bg-[#F1F5F9] cursor-pointer"
      >
        <X size={18} />
      </button>
    </div>
  );
}
