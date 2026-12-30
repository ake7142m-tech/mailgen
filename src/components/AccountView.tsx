import { User, ChevronRight, LogOut } from 'lucide-react';
import { ExportSettings, PasswordSettings, UserProfile } from '../types';
import { describePasswordSettings } from '../utils/emailGenerator';

interface AccountViewProps {
  profile: UserProfile;
  emailCount: number;
  passwordSettings: PasswordSettings;
  exportSettings: ExportSettings;
  onOpenModal: (modal: 'profile' | 'password' | 'export' | 'clear' | 'help' | 'terms') => void;
  onLogout: () => void;
}

export function AccountView({
  profile,
  emailCount,
  passwordSettings,
  exportSettings,
  onOpenModal,
  onLogout,
}: AccountViewProps) {
  const menuItems: Array<{
    key: 'password' | 'export' | 'clear' | 'help' | 'terms';
    label: string;
    hint?: string;
    danger?: boolean;
  }> = [
    {
      key: 'password',
      label: 'ตั้งค่ารหัสผ่านเริ่มต้น',
      hint: describePasswordSettings(passwordSettings),
    },
    {
      key: 'export',
      label: 'รูปแบบการส่งออกไฟล์ (.TXT / .CSV)',
      hint: `ค่าเริ่มต้น .${exportSettings.defaultFormat.toUpperCase()}`,
    },
    {
      key: 'clear',
      label: 'ล้างประวัติอีเมลในเครื่อง',
      hint: emailCount > 0 ? `ลบข้อมูลทั้งหมด ${emailCount} บัญชี` : 'ไม่มีข้อมูลให้ลบ',
      danger: true,
    },
    {
      key: 'help',
      label: 'ติดต่อแอดมิน / ช่วยเหลือ',
    },
    {
      key: 'terms',
      label: 'เงื่อนไขการใช้งานและนโยบาย',
    },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      {/* Profile Card */}
      <section className="bg-white border border-[#E5EAF2] rounded-3xl p-5 sm:p-6 shadow-[0_2px_10px_-4px_rgba(17,24,39,0.03)]">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-[#EEF4FF] border border-[#D8E5FD] flex items-center justify-center text-[#1668FA] shrink-0">
            <User size={26} strokeWidth={1.8} aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg sm:text-xl font-bold text-[#111827] truncate">
                {profile.displayName}
              </h2>
              <button
                type="button"
                onClick={() => onOpenModal('profile')}
                className="h-8 px-2.5 rounded-lg border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#374151] cursor-pointer whitespace-nowrap shrink-0"
              >
                แก้ไขชื่อ
              </button>
            </div>
            <p className="text-xs sm:text-sm text-[#5B6678] font-mono tabular-nums">
              Device ID: {profile.deviceId}
            </p>
            <p className="text-xs sm:text-sm font-medium text-[#1668FA] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
              <span className="whitespace-nowrap">แพ็กเกจ: {profile.planLabel}</span>
              <span aria-hidden="true" className="text-[#93C5FD]">·</span>
              <span className="whitespace-nowrap">สร้างแล้ว {emailCount} บัญชี</span>
            </p>
          </div>
        </div>
      </section>

      {/* Settings List */}
      <section className="bg-white border border-[#E5EAF2] rounded-3xl overflow-hidden shadow-[0_2px_10px_-4px_rgba(17,24,39,0.03)] divide-y divide-[#E5EAF2]">
        {menuItems.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => onOpenModal(item.key)}
            className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left hover:bg-[#F8FAFC] transition cursor-pointer min-h-[60px]"
          >
            <div className="min-w-0">
              <p
                className={`text-sm sm:text-base font-medium ${
                  item.danger ? 'text-[#DC2626]' : 'text-[#111827]'
                }`}
              >
                {item.label}
              </p>
              {item.hint && (
                <p className="text-xs text-[#6B7280] mt-0.5 truncate">{item.hint}</p>
              )}
            </div>
            <ChevronRight
              size={18}
              className={item.danger ? 'text-[#F87171] shrink-0' : 'text-[#9CA3AF] shrink-0'}
              aria-hidden="true"
            />
          </button>
        ))}
      </section>

      {/* Logout Button */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full h-12 rounded-2xl border border-[#E5EAF2] bg-white hover:bg-[#FEF2F2] hover:border-[#FECACA] hover:text-[#DC2626] text-sm font-semibold text-[#374151] transition flex items-center justify-center gap-2 cursor-pointer"
      >
        <LogOut size={17} aria-hidden="true" />
        <span>ออกจากระบบ</span>
      </button>
    </div>
  );
}
