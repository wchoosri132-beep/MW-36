import React, { useMemo, useState } from 'react';
import { Copy, Download, Printer, Send, X } from 'lucide-react';
import { useHub } from '../context/HubContext';
import { OFFICIAL_LOGO_TRANSPARENT } from '../data/officialAssets';
import { generateWeeklyExecutiveReport } from '../services/weeklyReportService';

export const WeeklyReportModal: React.FC = () => {
  const {
    state,
    weeklyReportOpen,
    setWeeklyReportOpen,
    createOutboxDraft,
    setActiveNav,
    recordProgressSnapshot,
    notify,
  } = useHub();

  const [mode, setMode] = useState<'full' | 'line'>('full');
  const report = useMemo(() => generateWeeklyExecutiveReport(state), [state]);

  if (!weeklyReportOpen) return null;

  const activeText = mode === 'full' ? report.markdownText : report.lineSummaryText;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeText);
      notify('คัดลอกข้อความรายงานประจำสัปดาห์แล้ว', 'success');
    } catch {
      notify('ไม่สามารถคัดลอกอัตโนมัติได้ กรุณาคัดลอกจากกล่องข้อความ', 'warning');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([report.markdownText], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MW36_Weekly_Summary_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify('ดาวน์โหลดไฟล์สรุปประจำสัปดาห์ (.md) แล้ว', 'success');
  };

  const handleSendToLineQueue = () => {
    createOutboxDraft({
      destinationId: 'line-dest-exec',
      recordType: 'weekly_report',
      recordId: null,
      messagePreview: report.lineSummaryText,
      ruleId: 'rule-weekly',
    });
    setWeeklyReportOpen(false);
    setActiveNav('line');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A0B]/45 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col rounded-2xl border border-[#EFE2C4] bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-4 border-b border-[#EFE2C4] px-6 py-4 bg-[#FFF9EB] rounded-t-2xl">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src={OFFICIAL_LOGO_TRANSPARENT}
              alt="36 ปี รพ.แม่วาง"
              className="h-11 w-11 object-contain shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#4E2A0E] truncate">
                สรุปความคืบหน้าประจำสัปดาห์
              </h2>
              <p className="mt-0.5 text-xs text-[#7C5D3E]">
                ข้อมูลจริง ณ วันที่ {report.asOfThaiDate}
              </p>
            </div>
          </div>
          <button
            onClick={() => setWeeklyReportOpen(false)}
            className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#EFE2C4]/60"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE2C4] px-6 py-3">
          <div className="flex items-center gap-1 rounded-lg bg-[#FDF2D4] p-1 text-xs">
            <button
              onClick={() => setMode('full')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                mode === 'full' ? 'bg-white text-[#8C5214] shadow-xs' : 'text-[#7C5D3E]'
              }`}
            >
              รายงานฉบับเต็มผู้บริหาร (Markdown/Print)
            </button>
            <button
              onClick={() => setMode('line')}
              className={`rounded-md px-3 py-1.5 font-medium transition-colors ${
                mode === 'line' ? 'bg-white text-[#8C5214] shadow-xs' : 'text-[#7C5D3E]'
              }`}
            >
              สรุปกระชับสำหรับส่งกลุ่ม LINE
            </button>
          </div>

          <button
            onClick={() => recordProgressSnapshot(`Snapshot ประจำสัปดาห์ (${report.asOfThaiDate})`)}
            className="rounded-lg border border-[#8C5214] px-3 py-1.5 text-xs font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
          >
            บันทึก Snapshot ลงกราฟแนวโน้ม
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <pre className="whitespace-pre-wrap rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] p-5 text-xs sm:text-sm leading-relaxed text-[#4E2A0E] font-sans">
            {activeText}
          </pre>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE2C4] bg-[#FFF9EB] px-6 py-3.5 rounded-b-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-3.5 py-2 text-xs font-medium text-[#4E2A0E] hover:bg-[#FDF2D4]"
            >
              <Copy className="h-3.5 w-3.5" />
              คัดลอกข้อความ
            </button>
            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-3.5 py-2 text-xs font-medium text-[#4E2A0E] hover:bg-[#FDF2D4]"
            >
              <Download className="h-3.5 w-3.5" />
              ดาวน์โหลด .md
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-3.5 py-2 text-xs font-medium text-[#4E2A0E] hover:bg-[#FDF2D4]"
            >
              <Printer className="h-3.5 w-3.5" />
              พิมพ์สรุป
            </button>
          </div>
          <button
            onClick={handleSendToLineQueue}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-4 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5" />
            ส่งเข้าคิวตรวจสอบ LINE
          </button>
        </div>
      </div>
    </div>
  );
};
