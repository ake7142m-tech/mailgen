import { useState } from 'react';
import {
  Search,
  Copy,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Trash2,
  Download,
  SlidersHorizontal,
  Mail,
  PlusCircle,
} from 'lucide-react';
import { EmailProvider, EmailRecord, SortOption } from '../types';
import {
  countEmailsByProvider,
  filterAndSortEmails,
  formatTimeTH,
  getProviderMeta,
} from '../utils/emailGenerator';

interface MyEmailsViewProps {
  emails: EmailRecord[];
  onCopyEmail: (address: string) => void;
  onCopyPassword: (password: string) => void;
  onCopyAllVisible: (visible: EmailRecord[]) => void;
  onDeleteEmail: (id: string) => void;
  onExportVisible: (visible: EmailRecord[], format: 'txt' | 'csv') => void;
  onStartCreate: () => void;
}

export function MyEmailsView({
  emails,
  onCopyEmail,
  onCopyPassword,
  onCopyAllVisible,
  onDeleteEmail,
  onExportVisible,
  onStartCreate,
}: MyEmailsViewProps) {
  const [query, setQuery] = useState('');
  const [providerFilter, setProviderFilter] = useState<EmailProvider | 'all'>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [revealedIds, setRevealedIds] = useState<Set<string>>(new Set());
  const [showSortBar, setShowSortBar] = useState(false);

  const counts = countEmailsByProvider(emails);
  const visibleEmails = filterAndSortEmails(emails, providerFilter, query, sort);

  const toggleReveal = (id: string) => {
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const tabs: Array<{ id: EmailProvider | 'all'; label: string; count: number }> = [
    { id: 'all', label: 'ทั้งหมด', count: counts.all },
    { id: 'gmail', label: 'Gmail', count: counts.gmail },
    { id: 'outlook', label: 'Outlook', count: counts.outlook },
    { id: 'yahoo', label: 'Yahoo', count: counts.yahoo },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Search & toolbar card */}
      <div className="bg-white border border-[#E5EAF2] rounded-3xl p-4 sm:p-5 shadow-[0_2px_10px_-4px_rgba(17,24,39,0.03)] space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหาอีเมล..."
              aria-label="ค้นหาอีเมล"
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E5EAF2] bg-[#F8FAFC] focus:bg-white text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:border-[#1668FA] focus:ring-2 focus:ring-[#1668FA]/15 transition"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowSortBar((prev) => !prev)}
            aria-label="ตัวเลือกการเรียงลำดับ"
            aria-expanded={showSortBar}
            className={`h-11 w-11 rounded-xl border flex items-center justify-center transition cursor-pointer shrink-0 ${
              showSortBar
                ? 'bg-[#EEF4FF] border-[#1668FA] text-[#1668FA]'
                : 'bg-white border-[#E5EAF2] text-[#374151] hover:bg-[#F8FAFC]'
            }`}
          >
            <SlidersHorizontal size={18} />
          </button>

          <button
            type="button"
            onClick={() => onExportVisible(visibleEmails, 'txt')}
            disabled={visibleEmails.length === 0}
            aria-label="ส่งออกรายการอีเมลเป็นไฟล์ TXT"
            className="h-11 px-3.5 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-sm font-medium text-[#111827] disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5 transition cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Download size={16} aria-hidden="true" />
            <span className="hidden sm:inline">ส่งออก .TXT</span>
          </button>
        </div>

        {/* Provider filter buttons */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-0.5"
          role="tablist"
          aria-label="กรองตามประเภทอีเมล"
        >
          {tabs.map((tab) => {
            const active = providerFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setProviderFilter(tab.id)}
                className={`h-9 px-3.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition cursor-pointer tabular-nums border ${
                  active
                    ? 'bg-[#1668FA] border-[#1668FA] text-white'
                    : 'bg-white border-[#E5EAF2] text-[#374151] hover:bg-[#F8FAFC]'
                }`}
              >
                {tab.id === 'all' ? `${tab.label} (${tab.count})` : `${tab.label} ${tab.count > 0 ? `(${tab.count})` : ''}`.trim()}
              </button>
            );
          })}
        </div>

        {/* Sort & bulk actions panel */}
        {showSortBar && (
          <div className="pt-3 border-t border-[#E5EAF2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <label htmlFor="email-sort-select" className="text-xs font-medium text-[#5B6678]">
                เรียงลำดับ:
              </label>
              <select
                id="email-sort-select"
                value={sort}
                onChange={(e) => setSort(e.target.value as SortOption)}
                className="h-9 px-2.5 rounded-lg border border-[#E5EAF2] bg-white text-sm text-[#111827] focus:outline-none focus:border-[#1668FA]"
              >
                <option value="newest">ล่าสุดก่อน</option>
                <option value="oldest">เก่าสุดก่อน</option>
                <option value="alpha">ชื่อ A–Z</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onCopyAllVisible(visibleEmails)}
                disabled={visibleEmails.length === 0}
                className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-[#F8FAFC] hover:bg-[#EEF4FF] hover:text-[#1668FA] text-xs font-medium text-[#374151] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                คัดลอกทั้งหมด ({visibleEmails.length})
              </button>
              <button
                type="button"
                onClick={() => onExportVisible(visibleEmails, 'csv')}
                disabled={visibleEmails.length === 0}
                className="h-9 px-3 rounded-lg border border-[#E5EAF2] bg-[#F8FAFC] hover:bg-[#EEF4FF] hover:text-[#1668FA] text-xs font-medium text-[#374151] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                ส่งออก .CSV
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Email list */}
      {visibleEmails.length === 0 ? (
        <div className="bg-white border border-[#E5EAF2] rounded-3xl p-10 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF4FF] text-[#1668FA] flex items-center justify-center mx-auto mb-3.5">
            <Mail size={26} aria-hidden="true" />
          </div>
          <h3 className="text-lg font-bold text-[#111827]">
            {emails.length === 0 ? 'ยังไม่มีรายการอีเมลในเครื่อง' : 'ไม่พบอีเมลที่ตรงกับเงื่อนไข'}
          </h3>
          <p className="text-sm text-[#5B6678] mt-1.5 max-w-sm mx-auto">
            {emails.length === 0
              ? 'เริ่มสร้างชุดอีเมลแรกของคุณเพื่อบันทึก คัดลอก หรือส่งออกเป็นไฟล์'
              : 'ลองเปลี่ยนคำค้นหา หรือเลือกดูประเภทอีเมลทั้งหมด'}
          </p>
          {emails.length === 0 ? (
            <button
              type="button"
              onClick={onStartCreate}
              className="mt-5 h-11 px-5 rounded-xl bg-[#1668FA] hover:bg-[#1254D1] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <PlusCircle size={17} aria-hidden="true" />
              <span>เริ่มสร้างอีเมล</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setProviderFilter('all');
              }}
              className="mt-5 h-11 px-5 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] text-[#111827] text-sm font-semibold cursor-pointer"
            >
              ล้างตัวกรองทั้งหมด
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {visibleEmails.map((item) => {
            const meta = getProviderMeta(item.provider);
            const revealed = revealedIds.has(item.id);
            return (
              <article
                key={item.id}
                data-testid="email-card"
                className="bg-white border border-[#E5EAF2] rounded-2xl p-4 sm:p-5 shadow-[0_2px_8px_-4px_rgba(17,24,39,0.03)] flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#5B6678] flex-wrap">
                      <span className="font-semibold text-[#374151]">{meta.label}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formatTimeTH(item.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#16A34A]">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        สำเร็จ
                      </span>
                    </div>
                    <p className="font-mono text-[15px] sm:text-base font-medium text-[#111827] mt-1.5 break-all">
                      {item.address}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5 text-xs text-[#5B6678]">
                      <span className="font-mono tracking-wider">
                        {revealed ? item.password : '••••••••••••'}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleReveal(item.id)}
                        aria-label={revealed ? `ซ่อนรหัสผ่าน ${item.address}` : `แสดงรหัสผ่าน ${item.address}`}
                        className="inline-flex items-center justify-center w-7 h-7 rounded-lg hover:bg-[#F1F5F9] text-[#6B7280] hover:text-[#111827] cursor-pointer"
                      >
                        {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onDeleteEmail(item.id)}
                    aria-label={`ลบอีเมล ${item.address}`}
                    className="w-9 h-9 rounded-xl flex items-center justify-center text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition shrink-0 cursor-pointer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => onCopyEmail(item.address)}
                    className="h-11 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] active:scale-[0.99] text-sm font-medium text-[#111827] flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap px-2"
                  >
                    <Copy size={15} className="text-[#4B5563] shrink-0" aria-hidden="true" />
                    <span className="truncate">คัดลอกอีเมล</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onCopyPassword(item.password)}
                    className="h-11 rounded-xl border border-[#E5EAF2] bg-white hover:bg-[#F8FAFC] active:scale-[0.99] text-sm font-medium text-[#111827] flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap px-2"
                  >
                    <KeyRound size={15} className="text-[#4B5563] shrink-0" aria-hidden="true" />
                    <span className="truncate">คัดลอกรหัสผ่าน</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
