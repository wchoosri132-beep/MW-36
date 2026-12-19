import React, { useState } from 'react';
import {
  AlertCircle,
  BellRing,
  CheckCircle2,
  Database,
  Play,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  SAMPLE_LIFEOS_2570_STAGING_JSON,
  stageExternalRecordsForReview,
} from '../../services/adapters';
import { formatThaiDate, formatThaiDateTime } from '../../services/progressEngine';
import { generateWeeklyExecutiveReport } from '../../services/weeklyReportService';
import type { StagingImportItem } from '../../types/mw36';

export const AutomationIntegrations: React.FC = () => {
  const {
    state,
    permissions,
    toggleAutomationGlobal,
    updateNotificationRule,
    createOutboxDraft,
    commitStagingItems,
    setActiveNav,
    notify,
  } = useHub();

  const [tab, setTab] = useState<'staging' | 'automation' | 'adapters'>('staging');
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [stagingItems, setStagingItems] = useState<StagingImportItem[]>([]);
  const [parseError, setParseError] = useState('');

  const handleAnalyzeStaging = (jsonSource?: string) => {
    const text = (jsonSource ?? rawJsonInput).trim();
    if (!text) {
      setParseError('กรุณาวางข้อมูล JSON หรือกดโหลดตัวอย่างทดสอบ LifeOS 2570');
      return;
    }
    try {
      const parsed = JSON.parse(text);
      const arr = Array.isArray(parsed) ? parsed : parsed.items ?? parsed.events ?? parsed.tasks;
      if (!Array.isArray(arr)) {
        setParseError('รูปแบบ JSON ต้องเป็น Array ของรายการงานหรือนัดหมาย');
        return;
      }
      const staged = stageExternalRecordsForReview(arr, state);
      setStagingItems(staged);
      setParseError('');
      notify(`วิเคราะห์ข้อมูล ${staged.length} รายการเรียบร้อย — กรุณาตรวจสอบก่อนยืนยันนำเข้า`, 'info');
    } catch {
      setParseError('ไม่สามารถอ่าน JSON ได้ กรุณาตรวจสอบเครื่องหมายและรูปแบบ');
    }
  };

  const handleLoadSampleLifeOS = () => {
    setRawJsonInput(SAMPLE_LIFEOS_2570_STAGING_JSON);
    handleAnalyzeStaging(SAMPLE_LIFEOS_2570_STAGING_JSON);
  };

  const handleToggleStagingRow = (stagingId: string) => {
    setStagingItems((prev) =>
      prev.map((item) => (item.stagingId === stagingId ? { ...item, selected: !item.selected } : item))
    );
  };

  const handleChangeStagingWs = (stagingId: string, wsId: string) => {
    setStagingItems((prev) =>
      prev.map((item) => (item.stagingId === stagingId ? { ...item, suggestedWorkstreamId: wsId } : item))
    );
  };

  const handleCommitSelected = () => {
    const result = commitStagingItems(stagingItems);
    if (result.importedTasks > 0 || result.importedEvents > 0) {
      setStagingItems([]);
      setRawJsonInput('');
    }
  };

  const handleDryRunRule = (ruleId: string, ruleName: string, destId: string) => {
    const preview =
      ruleId === 'rule-weekly'
        ? generateWeeklyExecutiveReport(state).lineSummaryText
        : `【Dry-run Automation Preview: ${ruleName}】\nทดสอบกฎแจ้งเตือนอัตโนมัติ (Phase 1 Simulation Only — ยังไม่ได้ส่งออก LINE จริง)\nณ เวลา ${formatThaiDateTime(new Date().toISOString())}`;
    createOutboxDraft({
      destinationId: destId,
      recordType: ruleId === 'rule-weekly' ? 'weekly_report' : 'manual',
      recordId: null,
      messagePreview: preview,
      ruleId,
    });
    setActiveNav('line');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#4E2A0E]">
            Automation & Integrations — ระบบอัตโนมัติ, Google Tasks/Calendar และ LifeOS 2570
          </h1>
          <p className="mt-0.5 text-xs text-[#7C5D3E]">
            คัดกรองเฉพาะงานโครงการ 36 ปี จาก LifeOS 2570 / Google Tasks / Calendar พร้อมกันข้อมูลซ้ำ และไม่กระทบฐานข้อมูลต้นฉบับ
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#EFE2C4] bg-white p-1 text-xs">
          <button
            onClick={() => setTab('staging')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'staging' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E]'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            นำเข้า & กันซ้ำ (LifeOS / Google)
          </button>
          <button
            onClick={() => setTab('automation')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'automation' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E]'
            }`}
          >
            <BellRing className="h-3.5 w-3.5" />
            กฎแจ้งเตือนอัตโนมัติ ({state.notificationRules.length})
          </button>
          <button
            onClick={() => setTab('adapters')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'adapters' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E]'
            }`}
          >
            <Database className="h-3.5 w-3.5" />
            สถานะ Adapters ({state.integrations.length})
          </button>
        </div>
      </div>

      {/* TAB 1: STAGING IMPORT & DEDUPLICATION (LIFEOS 2570 / GOOGLE TASKS / CALENDAR) */}
      {tab === 'staging' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-5 py-4 text-xs text-[#7C5D3E] space-y-1">
            <div className="font-semibold text-[#4E2A0E] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#8C5214]" />
              นโยบายการเชื่อม LifeOS 2570 (โฟลเดอร์งานครบ 36 ปี), Google Tasks และ Google Calendar
            </div>
            <p>
              1. ตรวจสอบรายการซ้ำด้วยคีย์ภายนอก (<span className="font-mono">provider + containerId + externalId</span>) เช่น รหัส Todoist/LifeOS <span className="font-mono text-[#8C5214]">6hrXCgC94X6Jp3Vm</span> ที่ผูกไว้แล้วใน Calendar Seed จะถูกกันซ้ำทันที
              <br />
              2. หากชื่อใกล้เคียงกันแต่ไม่มี ID เดิม ระบบจะแจ้งเตือน <strong className="text-[#B45309]">Possible Duplicate</strong> ให้ผู้บริหารตัดสินใจเอง ไม่รวมอัตโนมัติ และไม่เขียนทับข้อมูลเดิมใน LifeOS 2570 หรือ MW Strategy
            </p>
          </div>

          <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#4E2A0E]">
                Staging Import Console (วาง JSON จาก LifeOS 2570 / Google Tasks / Calendar)
              </h2>
              <button
                type="button"
                onClick={handleLoadSampleLifeOS}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#8C5214] px-3 py-1.5 text-xs font-medium text-[#8C5214] hover:bg-[#8C5214]/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                โหลดชุดข้อมูลทดสอบ LifeOS 2570 & Google Tasks (ทดสอบกันซ้ำ)
              </button>
            </div>

            <textarea
              rows={6}
              value={rawJsonInput}
              onChange={(e) => setRawJsonInput(e.target.value)}
              placeholder='วาง JSON Array เช่น [{"provider":"lifeos_2570","containerId":"lifeos_2570_folder_mw36","externalId":"...","entityType":"task","title":"..."}]'
              className="w-full rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-4 py-3 font-mono text-xs text-[#4E2A0E] focus:border-[#8C5214] focus:bg-white focus:outline-none"
            />

            {parseError && (
              <div className="text-xs text-[#B91C1C] flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4" />
                {parseError}
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => handleAnalyzeStaging()}
                className="rounded-lg bg-[#8C5214] px-4 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D]"
              >
                ตรวจสอบรายการและตรวจซ้ำ (Preview & Deduplicate)
              </button>
            </div>
          </div>

          {/* Staging Review Table */}
          {stagingItems.length > 0 && (
            <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5">
                <div className="text-xs">
                  <strong className="text-[#4E2A0E]">ผลการตรวจสอบก่อนนำเข้า ({stagingItems.length} รายการ):</strong>{' '}
                  <span className="text-[#7C5D3E]">
                    เลือกแล้ว {stagingItems.filter((i) => i.selected).length} รายการ (รายการที่ซ้ำจะไม่ถูกเลือกโดยอัตโนมัติ)
                  </span>
                </div>
                <button
                  disabled={!permissions.canManageIntegrations || stagingItems.filter((i) => i.selected).length === 0}
                  onClick={handleCommitSelected}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#6E3E0D] disabled:opacity-40"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  ยืนยันนำเข้ารายการที่เลือก
                </button>
              </div>

              <div className="divide-y divide-[#EFE2C4]">
                {stagingItems.map((item) => (
                  <div key={item.stagingId} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <label className="flex items-start gap-3 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={item.duplicateStatus === 'exact_match_existing'}
                        checked={item.selected}
                        onChange={() => handleToggleStagingRow(item.stagingId)}
                        className="mt-1 h-4 w-4 rounded accent-[#8C5214]"
                      />
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#7C5D3E]">
                          <span>{item.provider}</span>
                          <span>·</span>
                          <span>{item.entityType}</span>
                          <span>·</span>
                          <span>ID: {item.externalId}</span>
                          <span>·</span>
                          <span
                            className={`font-sans font-semibold ${
                              item.duplicateStatus === 'exact_match_existing'
                                ? 'text-[#B91C1C]'
                                : item.duplicateStatus === 'possible_duplicate'
                                ? 'text-[#B45309]'
                                : 'text-[#15803D]'
                            }`}
                          >
                            {item.duplicateStatus === 'exact_match_existing'
                              ? 'ซ้ำตรง External ID (บล็อกอัตโนมัติ)'
                              : item.duplicateStatus === 'possible_duplicate'
                              ? 'อาจซ้ำกับรายการเดิม (กรุณาตรวจสอบ)'
                              : 'รายการใหม่ (พร้อมนำเข้า)'}
                          </span>
                        </div>
                        <div className="text-sm font-medium text-[#4E2A0E]">{item.title}</div>
                        {item.matchedLocalId && (
                          <div className="text-[#B45309]">
                            พบรายการที่คล้าย/ตรงกันในระบบ: [{item.matchedLocalId}] {item.matchedLocalTitle}
                          </div>
                        )}
                        {item.notes && <div className="text-[#7C5D3E]">{item.notes}</div>}
                      </div>
                    </label>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={item.suggestedWorkstreamId}
                        onChange={(e) => handleChangeStagingWs(item.stagingId, e.target.value)}
                        className="rounded-lg border border-[#EFE2C4] bg-white px-2.5 py-1.5 text-xs"
                      >
                        {state.workstreams.filter((w) => !w.archivedAt).map((w) => (
                          <option key={w.id} value={w.id}>
                            {w.code} — {w.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Existing External Mappings Registry */}
          <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs font-semibold text-[#4E2A0E]">
              ทะเบียน External ID Mappings สำหรับกันข้อมูลซ้ำ ({state.externalMappings.length} รายการ)
            </div>
            <div className="divide-y divide-[#EFE2C4] max-h-60 overflow-y-auto">
              {state.externalMappings.map((m) => (
                <div key={m.id} className="px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono font-medium text-[#8C5214]">{m.provider}</span>
                    <span className="mx-2 text-[#DFCA9F]">·</span>
                    <span className="font-mono text-[#4E2A0E]">{m.externalId}</span>
                    <span className="mx-2 text-[#DFCA9F]">→</span>
                    <span className="font-mono text-[#7C5D3E]">
                      {m.entityType}:{m.localId}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#7C5D3E] tabular-nums">
                    Sync: {formatThaiDate(m.lastSyncedAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: AUTOMATION CENTER */}
      {tab === 'automation' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-[#EFE2C4] bg-white p-5">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-[#4E2A0E]">
                Global Automation Switch (ค่าเริ่มต้น: ปิด — Phase 1 Scheduler Preview Only)
              </div>
              <p className="text-xs text-[#7C5D3E]">
                ในต้นแบบ Phase 1 การเปิดสวิตช์นี้ใช้สำหรับทดสอบ Dry-run และสร้างตัวอย่างข้อความเท่านั้น ไม่ทำงานเบื้องหลังเมื่อปิดเบราว์เซอร์ (Phase 2 จะรัน Server-side Cron พร้อม Idempotency และ Retry/Backoff)
              </p>
            </div>
            <button
              disabled={!permissions.canManageIntegrations}
              onClick={() => toggleAutomationGlobal(!state.automationGlobalEnabled)}
              className={`rounded-lg px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                state.automationGlobalEnabled
                  ? 'bg-[#8C5214] text-white'
                  : 'border border-[#EFE2C4] bg-[#FFF9EB] text-[#7C5D3E]'
              }`}
            >
              {state.automationGlobalEnabled ? 'เปิดโหมดจำลอง (Preview Active)' : 'ปิดอยู่ (Disabled)'}
            </button>
          </div>

          <div className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4] bg-white">
            {state.notificationRules.map((rule) => {
              const destNames = rule.destinationIds
                .map((id) => state.lineDestinations.find((d) => d.id === id)?.displayName ?? id)
                .join(', ');
              return (
                <div key={rule.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                  <div className="space-y-1 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[#4E2A0E]">{rule.name}</span>
                      <span className="text-[#DFCA9F]">·</span>
                      <span className="text-[#8C5214] font-medium">{rule.schedule}</span>
                    </div>
                    <div className="text-[#7C5D3E]">
                      ปลายทาง: {destNames} · Quiet Hours: {rule.quietHours} ({rule.timezone}) · Dedup: {rule.dedupWindowHours} ชม.
                      {rule.approvalRequired ? ' · บังคับอนุมัติก่อนส่ง' : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <label className="inline-flex items-center gap-2 cursor-pointer rounded-lg border border-[#EFE2C4] px-3 py-1.5">
                      <input
                        type="checkbox"
                        disabled={!permissions.canManageIntegrations}
                        checked={rule.enabled}
                        onChange={(e) => updateNotificationRule(rule.id, { enabled: e.target.checked })}
                        className="rounded accent-[#8C5214]"
                      />
                      <span>{rule.enabled ? 'เปิดกฎ' : 'ปิดกฎ'}</span>
                    </label>

                    <button
                      onClick={() => handleDryRunRule(rule.id, rule.name, rule.destinationIds[0])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#8C5214] px-3 py-1.5 font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
                    >
                      <Play className="h-3.5 w-3.5" />
                      จำลองรัน (Preview)
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: INTEGRATION ADAPTERS STATUS */}
      {tab === 'adapters' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {state.integrations.map((cfg) => (
            <div key={cfg.id} className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#4E2A0E]">{cfg.displayName}</h3>
                <span className="font-mono text-[11px] font-medium text-[#64748B] shrink-0">
                  {cfg.status === 'not_connected' ? 'ยังไม่เชื่อมต่อ (Phase 1)' : cfg.status}
                </span>
              </div>
              <p className="text-[#7C5D3E]">{cfg.roleDescription}</p>
              <div className="rounded-lg bg-[#FFF9EB] border border-[#EFE2C4] p-3 space-y-1 text-[11px]">
                <div>
                  <strong className="text-[#4E2A0E]">ขอบเขต:</strong> {cfg.targetScope}
                </div>
                <div>
                  <strong className="text-[#8C5214]">หลักความปลอดภัยข้อมูลเดิม:</strong> {cfg.protectionRule}
                </div>
                {cfg.lastSyncedAt && (
                  <div className="tabular-nums text-[#7C5D3E]">
                    อัปเดต Seed ล่าสุด: {formatThaiDateTime(cfg.lastSyncedAt)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
