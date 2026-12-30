import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck, Layers, Download, Copy, MessageCircle } from 'lucide-react';
import { AppLogoMark } from './ProviderIcon';
import { CONTACT_HANDLE } from '../utils/auth';

interface LoginViewProps {
  onLogin: (username: string, password: string) => string | null;
  onCopyContact: (handle: string) => void;
}

export function LoginView({ onLogin, onCopyContact }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setError('กรุณากรอกชื่อผู้ใช้งาน');
      return;
    }
    if (!password) {
      setError('กรุณากรอกรหัสผ่าน');
      return;
    }

    const err = onLogin(trimmedUser, password);
    if (err) setError(err);
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <div className="w-full max-w-[420px] lg:max-w-[920px] bg-white border border-[#E5EAF2] rounded-3xl shadow-[0_12px_36px_-18px_rgba(17,24,39,0.12)] overflow-hidden grid lg:grid-cols-12">
        {/* Left desktop brand panel */}
        <div className="hidden lg:flex lg:col-span-5 bg-[#EEF4FF] border-r border-[#E5EAF2] p-10 flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <AppLogoMark size="md" />
              <div>
                <p className="text-lg font-bold text-[#111827] leading-tight">MailGen</p>
                <p className="text-xs text-[#5B6678]">เครื่องมือจัดการอีเมลในเครื่อง</p>
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <h2 className="text-2xl font-bold text-[#111827] leading-snug text-balance">
                สร้างและจัดการรายการอีเมลได้เป็นระบบในที่เดียว
              </h2>
              <p className="text-sm text-[#4B5563] leading-relaxed">
                เข้าสู่ระบบด้วยบัญชีที่ได้รับอนุญาตเพื่อใช้งานระบบสร้างและจัดการอีเมล
              </p>
            </div>
          </div>

          <div className="space-y-4 pt-8 border-t border-[#D8E3F8]">
            <div className="flex items-start gap-3">
              <Layers size={18} className="text-[#1668FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#111827]">รองรับ 3 ผู้ให้บริการหลัก</p>
                <p className="text-xs text-[#5B6678]">Gmail, Outlook และ Yahoo พร้อมล็อกโดเมนอัตโนมัติ</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Download size={18} className="text-[#1668FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#111827]">คัดลอกและส่งออกทันที</p>
                <p className="text-xs text-[#5B6678]">รองรับการดาวน์โหลดไฟล์ .TXT และ .CSV</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck size={18} className="text-[#1668FA] mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-[#111827]">ทำงานบนอุปกรณ์ของคุณ</p>
                <p className="text-xs text-[#5B6678]">ประวัติและรหัสผ่านบันทึกไว้ในเครื่อง ไม่ส่งออกภายนอก</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right login-only form panel */}
        <div className="lg:col-span-7 p-7 sm:p-9 lg:p-11 flex flex-col justify-center">
          <div className="flex flex-col items-center text-center mb-7">
            <div className="lg:hidden mb-4">
              <AppLogoMark size="lg" />
            </div>
            <h1 className="text-2xl font-bold text-[#111827] tracking-tight">เข้าสู่ระบบ</h1>
            <p className="text-sm text-[#5B6678] mt-1.5">
              จัดการและสร้างอีเมลอัตโนมัติในที่เดียว
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label
                htmlFor="auth-username"
                className="block text-sm font-medium text-[#374151] mb-1.5"
              >
                ชื่อผู้ใช้งาน
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="กรอกชื่อผู้ใช้งาน"
                className="w-full h-11 px-3.5 rounded-xl border border-[#D7DFEA] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1668FA] focus:ring-2 focus:ring-[#1668FA]/15 transition"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-sm font-medium text-[#374151] mb-1.5"
              >
                รหัสผ่าน
              </label>
              <div className="relative">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="กรอกรหัสผ่าน"
                  className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-[#D7DFEA] bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1668FA] focus:ring-2 focus:ring-[#1668FA]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'ซ่อนรหัสผ่าน' : 'แสดงรหัสผ่าน'}
                  className="absolute right-0 top-0 h-11 w-11 flex items-center justify-center text-[#6B7280] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1668FA] rounded-xl cursor-pointer"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-[#DC2626] bg-[#FEF2F2] border border-[#FECACA] rounded-xl px-3.5 py-2.5"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] active:scale-[0.99] text-white text-sm font-semibold transition flex items-center justify-center gap-2 cursor-pointer mt-2 shadow-[0_6px_16px_-6px_rgba(22,104,250,0.45)]"
            >
              <span>เข้าสู่ระบบ</span>
            </button>
          </form>

          {/* Contact section */}
          <div className="mt-6 pt-5 border-t border-[#E5EAF2]">
            <div className="rounded-2xl border border-[#E5EAF2] bg-[#F8FAFC] px-4 py-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <MessageCircle size={18} className="text-[#1668FA] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs text-[#5B6678]">ติดต่อแอดมิน / สอบถาม</p>
                  <p className="font-mono text-sm font-semibold text-[#111827] truncate">
                    {CONTACT_HANDLE}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onCopyContact(CONTACT_HANDLE)}
                aria-label={`คัดลอกช่องทางติดต่อ ${CONTACT_HANDLE}`}
                className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#EEF4FF] hover:text-[#1668FA] text-xs font-medium text-[#374151] inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition"
              >
                <Copy size={13} aria-hidden="true" />
                <span>คัดลอก</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
