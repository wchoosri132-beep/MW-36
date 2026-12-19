import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  MessageSquareText,
  Plus,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { evaluateLinePolicyWarnings } from '../../services/adapters';
import { formatThaiDateTime } from '../../services/progressEngine';
import { generateWeeklyExecutiveReport } from '../../services/weeklyReportService';
import type { LineDestination } from '../../types/mw36';

export const LineCommunicationCenter: React.FC = () => {
  const {
    state,
    permissions,
    addLineDestination,
    createOutboxDraft,
    approveOutboxItem,
    simulateSendOutboxItem,
  } = useHub();

  const [selectedDestId, setSelectedDestId] = useState(state.lineDestinations[1]?.id ?? state.lineDestinations[0]?.id ?? '');
  const [selectedTemplateId, setSelectedTemplateId] = useState(state.notificationTemplates[0]?.id ?? '');
  const [draftMessage, setDraftMessage] = useState(() => generateWeeklyExecutiveReport(state).lineSummaryText);

  const [showAddDest, setShowAddDest] = useState(false);
  const [destName, setDestName] = useState('');
  const [destType, setDestType] = useState<LineDestination['destinationType']>('working_group');

  const selectedDest = useMemo(
    () => state.lineDestinations.find((d) => d.id === selectedDestId) ?? state.lineDestinations[0],
    [selectedDestId, state.lineDestinations]
  );

  const liveWarnings = useMemo(() => {
    if (!selectedDest) return [];
    return evaluateLinePolicyWarnings(draftMessage, selectedDest);
  }, [draftMessage, selectedDest]);

  const handleLoadTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    if (tplId === 'tpl-weekly') {
      setDraftMessage(generateWeeklyExecutiveReport(state).lineSummaryText);
      return;
    }
    const tpl = state.notificationTemplates.find((t) => t.id === tplId);
    if (tpl) setDraftMessage(tpl.body);
  };

  const handleQueueDraft = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDest || !draftMessage.trim()) return;
    createOutboxDraft({
      destinationId: selectedDest.id,
      recordType: selectedTemplateId === 'tpl-weekly' ? 'weekly_report' : 'manual',
      recordId: null,
      messagePreview: draftMessage.trim(),
    });
  };

  const handleAddDest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!destName.trim()) return;
    addLineDestination({
      displayName: destName.trim(),
      destinationType: destType,
      externalRef: 'PENDING_LINE_WEBHOOK_BINDING',
      visibility: destType === 'oa_public_audience' ? 'approved_public' : 'internal',
      requiresApproval: destType === 'oa_public_audience',
      active: true,
    });
    setDestName('');
    setShowAddDest(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#4E2A0E]">
            LINE Communication Center — ศูนย์สื่อสารกลุ่มคณะทำงานและ LINE OA
          </h1>
          <p className="mt-0.5 text-xs text-[#7C5D3E]">
            รองรับการตรวจสอบและอนุมัติข้อความก่อนส่ง พร้อมแยกกลุ่มภายในออกจาก LINE OA สาธารณะ (เตรียมพร้อมสำหรับ LINE Messaging API ใน Phase 2)
          </p>
        </div>
        <div className="rounded-lg border border-[#B45309]/40 bg-[#FEF3C7]/40 px-3.5 py-2 text-xs text-[#92400E] font-medium">
          โหมดจำลอง Phase 1 (Simulated Only) — ยังไม่เชื่อมต่อ LINE API จริง
        </div>
      </div>

      {/* Technical Architecture Note */}
      <div className="rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 text-xs text-[#7C5D3E] space-y-1">
        <div>
          <strong className="text-[#4E2A0E]">สถาปัตยกรรม LINE Messaging API (Phase 2):</strong> LINE Notify ยุติบริการเมื่อ 31 มี.ค. 2568 แล้ว — ในระบบจริงจะใช้ LINE Messaging API ผ่าน Server-side Secret (ไม่เก็บ Channel Access Token ใน Frontend) โดยเชิญ LINE OA เข้ากลุ่มคณะทำงานเพื่อรับ <span className="font-mono">groupId</span> จาก Webhook และแยกจาก LINE OA Broadcast สาธารณะอย่างเด็ดขาด
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Cols: Composer + Policy Guard */}
        <form onSubmit={handleQueueDraft} className="lg:col-span-7 rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
              <MessageSquareText className="h-4 w-4 text-[#8C5214]" />
              ร่างข้อความและตรวจสอบก่อนส่ง (Approval Gate)
            </h2>
            <button
              type="button"
              onClick={() => setDraftMessage(generateWeeklyExecutiveReport(state).lineSummaryText)}
              className="text-xs font-medium text-[#8C5214] hover:underline"
            >
              ดึงสรุปประจำสัปดาห์ล่าสุด
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="block font-medium text-[#7C5D3E] mb-1">ปลายทาง (Destination)</label>
              <select
                value={selectedDestId}
                onChange={(e) => setSelectedDestId(e.target.value)}
                className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 focus:border-[#8C5214] focus:outline-none"
              >
                {state.lineDestinations.filter((d) => d.active).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.displayName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#7C5D3E] mb-1">เทมเพลตข้อความ</label>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleLoadTemplate(e.target.value)}
                className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 focus:border-[#8C5214] focus:outline-none"
              >
                {state.notificationTemplates.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#7C5D3E] mb-1">
              ข้อความที่จะแสดงตัวอย่าง (Preview)
            </label>
            <textarea
              rows={7}
              value={draftMessage}
              onChange={(e) => setDraftMessage(e.target.value)}
              className="w-full rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-4 py-3 text-sm text-[#4E2A0E] leading-relaxed focus:border-[#8C5214] focus:bg-white focus:outline-none"
            />
          </div>

          {/* Live Policy Guard Warnings */}
          {liveWarnings.length > 0 && (
            <div className="rounded-xl border border-[#B45309]/40 bg-[#FEF3C7]/35 p-3.5 space-y-1.5 text-xs text-[#92400E]">
              <div className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                ระบบตรวจสอบนโยบายก่อนส่ง ({liveWarnings.length} ข้อควรระวัง)
              </div>
              <ul className="list-disc pl-5 space-y-1">
                {liveWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-xs text-[#7C5D3E]">
              {selectedDest?.requiresApproval
                ? 'ปลายทางนี้ต้องผ่านการอนุมัติจาก ผอ. ก่อนจำลองการส่ง'
                : 'กลุ่มภายในพร้อมเข้าคิว Outbox เพื่อจำลองการส่ง'}
            </span>
            <button
              type="submit"
              disabled={!draftMessage.trim() || (!permissions.canEditTasks && !permissions.canSimulateLineSend)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-4 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] disabled:opacity-40 whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              {selectedDest?.requiresApproval ? 'ส่งเข้าคิวรออนุมัติ' : 'สร้างตัวอย่างเข้า Outbox'}
            </button>
          </div>
        </form>

        {/* Right 5 Cols: Destinations Directory */}
        <div className="lg:col-span-5 rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5">
            <h2 className="text-sm font-semibold text-[#4E2A0E]">ปลายทาง LINE ({state.lineDestinations.length})</h2>
            {permissions.canManageStructure && (
              <button
                onClick={() => setShowAddDest(!showAddDest)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#8C5214] hover:underline"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มกลุ่มปลายทาง
              </button>
            )}
          </div>

          {showAddDest && (
            <form onSubmit={handleAddDest} className="border-b border-[#EFE2C4] bg-[#FFF9EB] p-4 space-y-2.5 text-xs">
              <input
                required
                type="text"
                placeholder="ชื่อกลุ่ม LINE หรือช่องทาง *"
                value={destName}
                onChange={(e) => setDestName(e.target.value)}
                className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5"
              />
              <div className="flex gap-2">
                <select
                  value={destType}
                  onChange={(e) => setDestType(e.target.value as LineDestination['destinationType'])}
                  className="flex-1 rounded-lg border border-[#EFE2C4] bg-white px-2.5 py-1.5"
                >
                  <option value="internal_group">กลุ่มผู้บริหาร/กรรมการ (ภายใน)</option>
                  <option value="working_group">กลุ่มคณะทำงาน (ภายใน)</option>
                  <option value="oa_public_audience">LINE OA (สาธารณะ — บังคับอนุมัติ)</option>
                </select>
                <button type="submit" className="rounded-lg bg-[#8C5214] px-3 py-1.5 font-medium text-white">
                  เพิ่ม
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-[#EFE2C4]">
            {state.lineDestinations.map((d) => (
              <div key={d.id} className="px-5 py-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#4E2A0E]">{d.displayName}</span>
                  <span
                    className={
                      d.destinationType === 'oa_public_audience'
                        ? 'font-medium text-[#B45309]'
                        : 'text-[#8C5214]'
                    }
                  >
                    {d.destinationType === 'oa_public_audience' ? 'สาธารณะ (ต้องอนุมัติ)' : 'กลุ่มภายใน'}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#7C5D3E]">
                  Ref: {d.externalRef} · สถานะเชื่อมต่อ: ยังไม่เชื่อมต่อ (Phase 1)
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Outbox & Approval Queue Log */}
      <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#4E2A0E]">
              Outbox & ประวัติการตรวจสอบ / จำลองการส่ง ({state.outbox.length})
            </h2>
            <p className="text-xs text-[#7C5D3E]">
              ในโหมด Phase 1 ระบบบันทึกสถานะเป็น &ldquo;simulated&rdquo; เท่านั้น จะไม่บันทึกเป็น &ldquo;sent&rdquo; จนกว่าจะเชื่อม LINE Messaging API จริง
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#EFE2C4]">
          {state.outbox.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-[#7C5D3E]">
              ยังไม่มีรายการใน Outbox — สร้างร่างข้อความด้านบนหรือกด &ldquo;ขอรายงานผ่าน LINE&rdquo; จากงานใดก็ได้
            </div>
          ) : (
            state.outbox.map((item) => (
              <div key={item.id} className="p-5 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="text-xs space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#4E2A0E]">{item.destinationName}</span>
                      <span className="text-[#DFCA9F]">·</span>
                      <span
                        className={
                          item.status === 'simulated'
                            ? 'font-medium text-[#0369A1]'
                            : item.status === 'skipped'
                            ? 'text-[#B91C1C]'
                            : 'text-[#B45309] font-medium'
                        }
                      >
                        สถานะส่ง: {item.status.toUpperCase()}
                      </span>
                      <span className="text-[#DFCA9F]">·</span>
                      <span
                        className={
                          item.approvalStatus === 'approved'
                            ? 'text-[#15803D] font-medium'
                            : item.approvalStatus === 'rejected'
                            ? 'text-[#B91C1C]'
                            : 'text-[#B45309] font-medium'
                        }
                      >
                        อนุมัติ: {item.approvalStatus === 'approved' ? 'อนุมัติแล้ว' : item.approvalStatus === 'rejected' ? 'ไม่อนุมัติ' : 'รออนุมัติ'}
                      </span>
                    </div>
                    <div className="text-[#7C5D3E] tabular-nums">
                      เข้าคิว: {formatThaiDateTime(item.queuedAt)}
                      {item.sentAt ? ` · จำลองส่งเมื่อ: ${formatThaiDateTime(item.sentAt)}` : ''}
                      {item.approvedBy ? ` · อนุมัติโดย: ${item.approvedBy}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                    {item.approvalStatus === 'pending_approval' && permissions.canApproveLinePublic && (
                      <>
                        <button
                          onClick={() => approveOutboxItem(item.id, true)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#8C5214] px-3 py-1.5 font-medium text-white hover:bg-[#6E3E0D]"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          อนุมัติข้อความ
                        </button>
                        <button
                          onClick={() => approveOutboxItem(item.id, false)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EFE2C4] px-3 py-1.5 text-[#B91C1C] hover:bg-[#FEE2E2]/40"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          ไม่อนุมัติ
                        </button>
                      </>
                    )}
                    {item.approvalStatus === 'approved' && item.status !== 'simulated' && permissions.canSimulateLineSend && (
                      <button
                        onClick={() => simulateSendOutboxItem(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#8C5214] bg-[#8C5214]/10 px-3 py-1.5 font-medium text-[#8C5214] hover:bg-[#8C5214]/20"
                      >
                        <Send className="h-3.5 w-3.5" />
                        จำลองการส่ง (Create Preview Log)
                      </button>
                    )}
                  </div>
                </div>

                <pre className="whitespace-pre-wrap rounded-lg border border-[#EFE2C4] bg-[#FFF9EB] p-3.5 text-xs text-[#4E2A0E] font-sans leading-relaxed">
                  {item.messagePreview}
                </pre>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7C5D3E]">
                  <span>{item.resultNote}</span>
                  {item.policyWarnings.length > 0 && (
                    <span className="inline-flex items-center gap-1 text-[#B45309]">
                      <AlertTriangle className="h-3 w-3" />
                      มีข้อสังเกตเชิงนโยบาย {item.policyWarnings.length} ข้อ
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
