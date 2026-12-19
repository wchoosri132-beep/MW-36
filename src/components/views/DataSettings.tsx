import React, { useEffect, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Download,
  History,
  Plus,
  RotateCcw,
  Shield,
  Sliders,
  Upload,
} from 'lucide-react';
import { ROLE_LABELS, useHub } from '../../context/HubContext';
import { formatFileSize, formatThaiDateTime } from '../../services/progressEngine';
import { getBlobStorageStats } from '../../storage/indexedDb';
import type { UserRole } from '../../types/mw36';

export const DataSettings: React.FC = () => {
  const {
    state,
    permissions,
    switchRole,
    createWorkstream,
    updateWorkstream,
    reorderWorkstream,
    archiveWorkstreamSafe,
    restoreWorkstream,
    restoreTask,
    restoreDocument,
    updateStatusConfig,
    addDocumentCategory,
    exportFullJsonBackup,
    importFullJsonBackup,
    resetToSeedData,
    notify,
  } = useHub();

  const [tab, setTab] = useState<'structure' | 'roles' | 'knowledge' | 'backup' | 'audit'>('structure');

  // New workstream form
  const [wsCode, setWsCode] = useState('');
  const [wsName, setWsName] = useState('');
  const [wsDesc, setWsDesc] = useState('');
  const [wsColor, setWsColor] = useState('#8C5214');
  const [wsWeight, setWsWeight] = useState('1');

  // Safe archive modal for workstream
  const [archivingWsId, setArchivingWsId] = useState<string | null>(null);
  const [migrateTargetId, setMigrateTargetId] = useState<string>('');

  // New doc category
  const [newDocCat, setNewDocCat] = useState('');

  // Backup import
  const [backupImportText, setBackupImportText] = useState('');
  const [blobStats, setBlobStats] = useState({ count: 0, totalBytes: 0 });
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    getBlobStorageStats().then(setBlobStats);
  }, [state.documents.length]);

  const activeWorkstreams = [...state.workstreams]
    .filter((w) => !w.archivedAt)
    .sort((a, b) => a.order - b.order);
  const archivedWorkstreams = state.workstreams.filter((w) => w.archivedAt);
  const archivedTasks = state.tasks.filter((t) => t.archivedAt);
  const archivedDocs = state.documents.filter((d) => d.archivedAt);

  const handleAddWorkstream = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wsName.trim()) return;
    createWorkstream({
      code: wsCode || `WS${String(state.workstreams.length + 1).padStart(2, '0')}`,
      name: wsName,
      description: wsDesc,
      color: wsColor,
      weight: Number(wsWeight) || 1,
    });
    setWsCode('');
    setWsName('');
    setWsDesc('');
    setWsWeight('1');
  };

  const handleDownloadJsonBackup = () => {
    const json = exportFullJsonBackup();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MW36_Backup_Metadata_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('ส่งออกไฟล์สำรองข้อมูล JSON (Metadata) เรียบร้อยแล้ว', 'success');
  };

  const handleDownloadTasksCsv = () => {
    const header = ['ID', 'Workstream', 'Title', 'Status', 'DueDate', 'Progress', 'SuggestedRole', 'NextAction'];
    const rows = state.tasks
      .filter((t) => !t.archivedAt)
      .map((t) => {
        const st = state.statuses.find((s) => s.id === t.statusId)?.label ?? t.statusId;
        return [
          t.id,
          t.workstreamId,
          `"${t.title.replace(/"/g, '""')}"`,
          `"${st}"`,
          t.dueDate ?? '',
          t.manualProgress !== null ? String(t.manualProgress) : 'unverified',
          `"${t.suggestedRole.replace(/"/g, '""')}"`,
          `"${t.nextAction.replace(/"/g, '""')}"`,
        ].join(',');
      });
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MW36_Tasks_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('ส่งออกตารางงานเป็นไฟล์ CSV แล้ว', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#4E2A0E]">
            Data, Roles & Settings — โครงสร้างกลุ่มงาน สิทธิ์ ข้อมูล และประวัติการเปลี่ยนแปลง
          </h1>
          <p className="mt-0.5 text-xs text-[#7C5D3E]">
            เพิ่ม ลด แก้ไข ย้าย จัดลำดับ Workstreams และสถานะได้เองโดยไม่กระทบงานที่อ้างอิง ID เดิม
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#EFE2C4] bg-white p-1 text-xs">
          {[
            { id: 'structure', label: 'โครงสร้าง Workstreams & สถานะ', icon: Sliders },
            { id: 'roles', label: 'สิทธิ์ผู้ใช้ (Demo RBAC)', icon: Shield },
            { id: 'knowledge', label: 'คลังความรู้โครงการ', icon: BookOpen },
            { id: 'backup', label: 'สำรอง/กู้คืนข้อมูล', icon: Download },
            { id: 'audit', label: `Audit Log (${state.auditLogs.length})`, icon: History },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
                  tab === item.id ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DYNAMIC STRUCTURE MANAGER */}
      {tab === 'structure' && (
        <div className="space-y-6">
          {/* Workstreams CRUD & Reorder */}
          <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5">
              <h2 className="text-sm font-semibold text-[#4E2A0E]">
                จัดการกลุ่มงานหลัก (Workstreams) — แก้ไขชื่อ จัดลำดับ น้ำหนัก และเก็บถาวรแบบป้องกัน Orphan
              </h2>
            </div>

            <div className="divide-y divide-[#EFE2C4]">
              {activeWorkstreams.map((ws, index) => {
                const refTaskCount = state.tasks.filter((t) => !t.archivedAt && t.workstreamId === ws.id).length;
                return (
                  <div key={ws.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <div className="flex flex-1 flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          disabled={!permissions.canManageStructure || index === 0}
                          onClick={() => reorderWorkstream(ws.id, 'up')}
                          className="rounded border border-[#EFE2C4] p-1 text-[#7C5D3E] hover:bg-[#FFF9EB] disabled:opacity-30"
                          title="เลื่อนขึ้น"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          disabled={!permissions.canManageStructure || index === activeWorkstreams.length - 1}
                          onClick={() => reorderWorkstream(ws.id, 'down')}
                          className="rounded border border-[#EFE2C4] p-1 text-[#7C5D3E] hover:bg-[#FFF9EB] disabled:opacity-30"
                          title="เลื่อนลง"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <input
                        type="color"
                        disabled={!permissions.canManageStructure}
                        value={ws.color}
                        onChange={(e) => updateWorkstream(ws.id, { color: e.target.value })}
                        className="h-7 w-7 cursor-pointer rounded border border-[#EFE2C4] bg-white p-0.5 shrink-0"
                      />

                      <span className="font-mono font-semibold text-[#7C5D3E] w-14 shrink-0">{ws.code}</span>

                      <input
                        type="text"
                        disabled={!permissions.canManageStructure}
                        value={ws.name}
                        onChange={(e) => updateWorkstream(ws.id, { name: e.target.value })}
                        className="flex-1 rounded-lg border border-[#EFE2C4] px-3 py-1.5 font-medium text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FFF9EB]"
                      />

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[#7C5D3E]">น้ำหนัก:</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          disabled={!permissions.canManageStructure}
                          value={ws.weight}
                          onChange={(e) =>
                            updateWorkstream(ws.id, { weight: Math.max(1, Number(e.target.value) || 1) })
                          }
                          className="w-14 rounded-lg border border-[#EFE2C4] px-2 py-1.5 text-center tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between lg:justify-end gap-3 shrink-0">
                      <span className="text-[#7C5D3E] tabular-nums">{refTaskCount} งานอ้างอิง</span>
                      {permissions.canManageStructure && (
                        <button
                          onClick={() => {
                            setArchivingWsId(ws.id);
                            setMigrateTargetId('');
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EFE2C4] px-2.5 py-1.5 text-[#B45309] hover:bg-[#FEF3C7]/40"
                        >
                          <Archive className="h-3.5 w-3.5" />
                          เก็บถาวร
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Workstream Form */}
            {permissions.canManageStructure && (
              <form
                onSubmit={handleAddWorkstream}
                className="border-t border-[#EFE2C4] bg-[#FFF9EB] p-4 grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs"
              >
                <input
                  type="text"
                  placeholder="รหัส เช่น WS09"
                  value={wsCode}
                  onChange={(e) => setWsCode(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5 font-mono"
                />
                <input
                  required
                  type="text"
                  placeholder="ชื่อกลุ่มงานใหม่ *"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5"
                />
                <input
                  type="text"
                  placeholder="คำอธิบายขอบเขต"
                  value={wsDesc}
                  onChange={(e) => setWsDesc(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#8C5214] px-3 py-1.5 font-medium text-white hover:bg-[#6E3E0D]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  เพิ่มกลุ่มงาน
                </button>
              </form>
            )}
          </div>

          {/* Safe Archive Modal for Workstream */}
          {archivingWsId && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
              <div className="w-full max-w-md rounded-2xl border border-[#EFE2C4] bg-white p-6 space-y-4 shadow-2xl text-xs">
                <h3 className="text-base font-semibold text-[#4E2A0E]">ยืนยันเก็บถาวรกลุ่มงาน {archivingWsId}</h3>
                <p className="text-[#7C5D3E] leading-relaxed">
                  มีรายการงานที่อ้างอิงกลุ่มงานนี้อยู่{' '}
                  <strong className="text-[#4E2A0E]">
                    {state.tasks.filter((t) => t.workstreamId === archivingWsId).length} รายการ
                  </strong>
                  — เลือกว่าจะย้ายงานทั้งหมดไปกลุ่มงานอื่น หรือคงกลุ่มเดิมแบบ archived (ป้องกัน orphan record)
                </p>
                <select
                  value={migrateTargetId}
                  onChange={(e) => setMigrateTargetId(e.target.value)}
                  className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2"
                >
                  <option value="">ไม่ย้ายงาน (คงการอ้างอิงเดิมแบบ archived)</option>
                  {activeWorkstreams
                    .filter((w) => w.id !== archivingWsId)
                    .map((w) => (
                      <option key={w.id} value={w.id}>
                        ย้ายงานทั้งหมดไปที่ {w.code} — {w.name}
                      </option>
                    ))}
                </select>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setArchivingWsId(null)}
                    className="rounded-lg border border-[#EFE2C4] px-3.5 py-2 text-[#7C5D3E]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={() => {
                      archiveWorkstreamSafe(archivingWsId, migrateTargetId || null);
                      setArchivingWsId(null);
                    }}
                    className="rounded-lg bg-[#B45309] px-4 py-2 font-medium text-white"
                  >
                    ยืนยันเก็บถาวร
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Status Labels & Document Categories */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
              <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs font-semibold text-[#4E2A0E]">
                สถานะงาน (แก้ชื่อภาษาไทย/สีได้ โดยคงความหมาย Semantic State)
              </div>
              <div className="divide-y divide-[#EFE2C4]">
                {state.statuses.map((s) => (
                  <div key={s.id} className="px-4 py-2.5 flex items-center gap-3 text-xs">
                    <input
                      type="color"
                      disabled={!permissions.canManageStructure}
                      value={s.color}
                      onChange={(e) => updateStatusConfig(s.id, { color: e.target.value })}
                      className="h-6 w-6 rounded border border-[#EFE2C4] p-0.5"
                    />
                    <input
                      type="text"
                      disabled={!permissions.canManageStructure}
                      value={s.label}
                      onChange={(e) => updateStatusConfig(s.id, { label: e.target.value })}
                      className="flex-1 rounded-lg border border-[#EFE2C4] px-2.5 py-1 text-[#4E2A0E]"
                    />
                    <span className="font-mono text-[11px] text-[#7C5D3E] w-24 text-right">
                      {s.semanticState}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
              <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs font-semibold text-[#4E2A0E]">
                หมวดหมู่เอกสาร ({state.documentCategories.length})
              </div>
              <div className="p-4 space-y-2 text-xs">
                <div className="flex flex-wrap gap-2">
                  {state.documentCategories.map((c) => (
                    <span key={c.id} className="rounded-md border border-[#EFE2C4] bg-[#FFF9EB] px-2.5 py-1 text-[#4E2A0E]">
                      {c.name}
                    </span>
                  ))}
                </div>
                {permissions.canManageStructure && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      addDocumentCategory(newDocCat);
                      setNewDocCat('');
                    }}
                    className="flex gap-2 pt-2"
                  >
                    <input
                      type="text"
                      placeholder="เพิ่มหมวดเอกสารใหม่..."
                      value={newDocCat}
                      onChange={(e) => setNewDocCat(e.target.value)}
                      className="flex-1 rounded-lg border border-[#EFE2C4] px-3 py-1.5"
                    />
                    <button type="submit" className="rounded-lg bg-[#8C5214] px-3 py-1.5 font-medium text-white">
                      เพิ่มหมวด
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>

          {/* Archive Restore Section */}
          {(archivedWorkstreams.length > 0 || archivedTasks.length > 0 || archivedDocs.length > 0) && (
            <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-[#4E2A0E]">คลังเก็บถาวร (Archive / กู้คืนข้อมูล)</h3>
              {archivedWorkstreams.map((w) => (
                <div key={w.id} className="flex items-center justify-between border-b border-[#FDF2D4] pb-2">
                  <span>กลุ่มงาน: {w.code} {w.name}</span>
                  <button
                    onClick={() => restoreWorkstream(w.id)}
                    className="inline-flex items-center gap-1 text-[#8C5214] font-medium hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    กู้คืน
                  </button>
                </div>
              ))}
              {archivedTasks.map((t) => (
                <div key={t.id} className="flex items-center justify-between border-b border-[#FDF2D4] pb-2">
                  <span>งาน: [{t.id}] {t.title}</span>
                  <button
                    onClick={() => restoreTask(t.id)}
                    className="inline-flex items-center gap-1 text-[#8C5214] font-medium hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    กู้คืน
                  </button>
                </div>
              ))}
              {archivedDocs.map((d) => (
                <div key={d.id} className="flex items-center justify-between border-b border-[#FDF2D4] pb-2">
                  <span>เอกสาร: {d.title}</span>
                  <button
                    onClick={() => restoreDocument(d.id)}
                    className="inline-flex items-center gap-1 text-[#8C5214] font-medium hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    กู้คืน
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DEMO ROLES & RBAC MATRIX */}
      {tab === 'roles' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#B45309]/40 bg-[#FEF3C7]/35 px-5 py-3.5 text-xs text-[#92400E]">
            <strong>หมายเหตุความปลอดภัย (Phase 1 Demo Role):</strong> ตัวสลับบทบาทด้านล่างใช้สำหรับตรวจสอบประสบการณ์ใช้งาน (UX) ตามสิทธิ์แต่ละตำแหน่งเท่านั้น ยังไม่ใช่ Security Boundary ระดับ Production — ใน Phase 2 ต้องเชื่อมระบบยืนยันตัวตน (Authentication) และบังคับสิทธิ์ฝั่ง Server (Server-side RBAC)
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(Object.keys(ROLE_LABELS) as UserRole[]).map((roleKey) => {
              const info = ROLE_LABELS[roleKey];
              const isCurrent = state.activeRole === roleKey;
              return (
                <button
                  key={roleKey}
                  onClick={() => switchRole(roleKey)}
                  className={`rounded-xl border p-5 text-left transition-colors ${
                    isCurrent
                      ? 'border-[#8C5214] bg-[#8C5214]/5'
                      : 'border-[#EFE2C4] bg-white hover:border-[#8C5214]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-[#4E2A0E]">{info.label}</span>
                    {isCurrent && <span className="text-xs font-semibold text-[#8C5214]">กำลังใช้งาน ✓</span>}
                  </div>
                  <p className="mt-1.5 text-xs text-[#7C5D3E]">{info.summary}</p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PROJECT KNOWLEDGE BASE REFERENCE */}
      {tab === 'knowledge' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-[#4E2A0E]">ข้อเท็จจริงและบริบทโครงการจริง (Project Knowledge Base V1.0)</h2>
            <div className="divide-y divide-[#EFE2C4]">
              {state.facts.map((f) => (
                <div key={f.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="text-[#4E2A0E]">{f.label}</div>
                  <span className="font-mono text-[11px] text-[#7C5D3E] shrink-0">
                    {f.id} · {f.evidenceStatus} · {f.sourceIds.join(', ')}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3 text-xs">
            <h2 className="text-sm font-semibold text-[#4E2A0E]">แหล่งเอกสารต้นทางที่อ้างอิง ({state.sources.length} รายการ)</h2>
            <div className="divide-y divide-[#EFE2C4] max-h-80 overflow-y-auto">
              {state.sources.map((s) => (
                <div key={s.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono font-semibold text-[#8C5214] mr-2">{s.id}</span>
                    <span className="text-[#4E2A0E]">{s.title}</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#7C5D3E]">
                    {s.evidenceStatus} {s.documentDate ? `· ${s.documentDate}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: BACKUP, EXPORT & RESTORE */}
      {tab === 'backup' && (
        <div className="space-y-5 text-xs">
          <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[#4E2A0E]">สำรองและส่งออกข้อมูล (Backup & Export)</h2>
              <p className="text-[#7C5D3E] mt-0.5">
                พื้นที่จัดเก็บปัจจุบัน: IndexedDB ในเบราว์เซอร์เครื่องนี้ (ไฟล์แนบ Binary Blob ที่อัปโหลดไว้: {blobStats.count} ไฟล์, {formatFileSize(blobStats.totalBytes)})
              </p>
              <p className="text-[#B45309] mt-1">
                หมายเหตุ: การส่งออก JSON Backup จะส่งออกเฉพาะข้อมูลโครงสร้างและ Metadata (ไม่รวมไฟล์ Binary Blob ที่อัปโหลด — กรุณาดาวน์โหลดไฟล์ต้นฉบับแยกต่างหาก และไม่มี Secret/Token ใดๆ ในไฟล์)
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleDownloadJsonBackup}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-4 py-2 font-medium text-white hover:bg-[#6E3E0D]"
              >
                <Download className="h-4 w-4" />
                ส่งออก JSON Backup (Metadata)
              </button>
              <button
                onClick={handleDownloadTasksCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-4 py-2 font-medium text-[#4E2A0E] hover:bg-[#FDF2D4]"
              >
                <Download className="h-4 w-4" />
                ส่งออกรายการงาน (CSV)
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-1.5">
              <Upload className="h-4 w-4 text-[#8C5214]" />
              นำเข้าไฟล์สำรองข้อมูล JSON (Restore Backup)
            </h2>
            <textarea
              rows={4}
              value={backupImportText}
              onChange={(e) => setBackupImportText(e.target.value)}
              placeholder="วางเนื้อหาไฟล์ MW36_Backup_Metadata_*.json ที่นี่..."
              className="w-full rounded-lg border border-[#EFE2C4] bg-[#FFF9EB] p-3 font-mono text-xs"
            />
            <button
              disabled={!permissions.canManageStructure || !backupImportText.trim()}
              onClick={() => {
                const res = importFullJsonBackup(backupImportText);
                if (!res.ok) notify(res.error ?? 'นำเข้าไม่สำเร็จ', 'error');
                else setBackupImportText('');
              }}
              className="rounded-lg border border-[#8C5214] px-4 py-2 font-medium text-[#8C5214] hover:bg-[#8C5214]/10 disabled:opacity-40"
            >
              กู้คืนข้อมูลจาก JSON
            </button>
          </div>

          {permissions.canManageStructure && (
            <div className="rounded-xl border border-[#B91C1C]/30 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#B91C1C]">รีเซ็ตข้อมูลกลับสู่ชุดตั้งต้น (Reset to Seed Data)</h3>
                <p className="text-[#7C5D3E]">ล้างข้อมูลจำลองในเครื่องนี้และโหลด MW36 Seed + Calendar Seed ใหม่ (ไม่กระทบระบบภายนอก)</p>
              </div>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="rounded-lg border border-[#B91C1C] px-4 py-2 font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/40 whitespace-nowrap"
                >
                  รีเซ็ตกลับสู่ค่าเริ่มต้น
                </button>
              ) : (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-[#EFE2C4] px-3 py-2 text-[#7C5D3E]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={async () => {
                      await resetToSeedData();
                      setConfirmReset(false);
                    }}
                    className="rounded-lg bg-[#B91C1C] px-4 py-2 font-medium text-white"
                  >
                    ยืนยันล้างและโหลด Seed ใหม่
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: AUDIT LOG */}
      {tab === 'audit' && (
        <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
          <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs font-semibold text-[#4E2A0E]">
            ประวัติการเปลี่ยนแปลงข้อมูล (Audit Trail — ไม่บันทึก Secret/Token)
          </div>
          <div className="divide-y divide-[#EFE2C4] max-h-[65vh] overflow-y-auto">
            {state.auditLogs.map((log) => (
              <div key={log.id} className="px-5 py-3 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-medium text-[#4E2A0E]">{log.summary}</div>
                  <div className="text-[11px] text-[#7C5D3E]">
                    ผู้ดำเนินการ: {log.actorName} · <span className="font-mono">{log.action}</span> ·{' '}
                    <span className="font-mono">{log.entityType}:{log.entityId}</span>
                  </div>
                </div>
                <span className="text-[11px] text-[#7C5D3E] tabular-nums shrink-0">
                  {formatThaiDateTime(log.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
