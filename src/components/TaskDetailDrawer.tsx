import React, { useMemo, useState } from 'react';
import {
  Archive,
  Calendar,
  CheckSquare,
  Copy,
  FileText,
  GitBranch,
  MessageSquare,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useHub } from '../context/HubContext';
import {
  formatThaiDate,
  formatThaiDateTime,
  getStatusConfig,
  getTaskEffectiveProgress,
  getTaskRag,
} from '../services/progressEngine';
import type { ChecklistItem, Task } from '../types/mw36';

export const TaskDetailDrawer: React.FC = () => {
  const {
    state,
    permissions,
    selectedTaskId,
    closeTaskDrawer,
    updateTask,
    duplicateTask,
    archiveTask,
    createTask,
    addTaskComment,
    addTaskDependency,
    removeTaskDependency,
    linkDocument,
    unlinkDocument,
    createOutboxDraft,
    setActiveNav,
    openTaskDrawer,
    notify,
  } = useHub();

  const [tab, setTab] = useState<'details' | 'links' | 'docs' | 'comments'>('details');
  const [newCheckLabel, setNewCheckLabel] = useState('');
  const [newCheckWeight, setNewCheckWeight] = useState('1');
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [newDepId, setNewDepId] = useState('');
  const [depError, setDepError] = useState('');
  const [newComment, setNewComment] = useState('');
  const [selectedDocToLink, setSelectedDocToLink] = useState('');

  const task = useMemo(
    () => state.tasks.find((t) => t.id === selectedTaskId) ?? null,
    [state.tasks, selectedTaskId]
  );

  if (!task) return null;

  const activeTasks = state.tasks.filter((t) => !t.archivedAt);
  const statusCfg = getStatusConfig(state, task.statusId);
  const effProgress = getTaskEffectiveProgress(task, activeTasks, state.statuses);
  const todayISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
  const rag = getTaskRag(task, statusCfg.semanticState, todayISO);
  const subtasks = activeTasks.filter((t) => t.parentTaskId === task.id);
  const linkedDocLinks = state.documentLinks.filter(
    (l) => l.entityType === 'task' && l.entityId === task.id
  );
  const linkedEvents = state.events.filter((e) => e.linkedTaskId === task.id);
  const ws = state.workstreams.find((w) => w.id === task.workstreamId);

  const handleToggleOwner = (personId: string) => {
    if (!permissions.canEditTasks) return;
    const exists = task.ownerIds.includes(personId);
    const nextOwners = exists
      ? task.ownerIds.filter((id) => id !== personId)
      : [...task.ownerIds, personId];
    updateTask(task.id, { ownerIds: nextOwners }, `อัปเดตผู้รับผิดชอบงาน ${task.id}`);
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canEditTasks || !newCheckLabel.trim()) return;
    const item: ChecklistItem = {
      id: `chk-${Date.now().toString(36)}`,
      label: newCheckLabel.trim(),
      done: false,
      weight: Math.max(1, Number(newCheckWeight) || 1),
      dueDate: null,
      completedAt: null,
      order: task.checklist.length + 1,
    };
    updateTask(
      task.id,
      { checklist: [...task.checklist, item], progressMode: 'checklist' },
      `เพิ่มรายการ Checklist ในงาน ${task.id}`
    );
    setNewCheckLabel('');
    setNewCheckWeight('1');
  };

  const handleToggleChecklist = (chkId: string) => {
    if (!permissions.canEditTasks) return;
    const now = new Date().toISOString();
    const updated = task.checklist.map((c) =>
      c.id === chkId ? { ...c, done: !c.done, completedAt: !c.done ? now : null } : c
    );
    updateTask(task.id, { checklist: updated }, `อัปเดต Checklist ในงาน ${task.id}`);
  };

  const handleDeleteChecklist = (chkId: string) => {
    if (!permissions.canEditTasks) return;
    updateTask(
      task.id,
      { checklist: task.checklist.filter((c) => c.id !== chkId) },
      `ลบรายการ Checklist ในงาน ${task.id}`
    );
  };

  const handleCreateSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!permissions.canEditTasks || !newSubtaskTitle.trim()) return;
    createTask({
      title: newSubtaskTitle.trim(),
      workstreamId: task.workstreamId,
      parentTaskId: task.id,
      statusId: 'status-todo',
      manualProgress: 0,
    });
    if (task.progressMode !== 'subtask_rollup') {
      updateTask(task.id, { progressMode: 'subtask_rollup' });
    }
    setNewSubtaskTitle('');
  };

  const handleAddDep = () => {
    if (!newDepId) return;
    const res = addTaskDependency(task.id, newDepId);
    if (!res.ok) {
      setDepError(res.error ?? 'ไม่สามารถเชื่อม Dependency ได้');
    } else {
      setDepError('');
      setNewDepId('');
      notify('เพิ่มความเชื่อมโยง Dependency แล้ว', 'success');
    }
  };

  const handleSendLineDraft = () => {
    const ownersText =
      task.ownerIds.length > 0
        ? task.ownerIds
            .map((id) => state.people.find((p) => p.id === id)?.name ?? id)
            .join(', ')
        : `ยังไม่ระบุ (${task.suggestedRole || 'รอแต่งตั้ง'})`;
    const msg = [
      `【อัปเดตงาน | โครงการ 36 ปี รพ.แม่วาง】`,
      `งาน: ${task.title} (${task.id})`,
      `กลุ่มงาน: ${ws?.code ?? task.workstreamId} ${ws?.name ?? ''}`,
      `สถานะ: ${statusCfg.label} | ความก้าวหน้า: ${effProgress !== null ? `${effProgress}%` : 'ยังไม่รายงาน'}`,
      `กำหนดส่ง: ${formatThaiDate(task.dueDate)}`,
      `ผู้รับผิดชอบ: ${ownersText}`,
      `Next Action: ${task.nextAction || 'กรุณาอัปเดตสถานะใน MW 36 Project Hub'}`,
    ].join('\n');
    createOutboxDraft({
      destinationId: 'line-dest-working',
      recordType: 'task',
      recordId: task.id,
      messagePreview: msg,
    });
    closeTaskDrawer();
    setActiveNav('line');
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="relative flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl border-l border-[#EFE2C4]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#EFE2C4] px-6 py-4 bg-[#FFF9EB]">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C5D3E] font-mono">
              <span>{task.id}</span>
              <span aria-hidden="true">·</span>
              <span>{ws?.code} {ws?.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">หลักฐาน: {task.evidenceStatus}</span>
            </div>
            <h2 className="mt-1 text-lg font-semibold text-[#4E2A0E] leading-snug">
              {task.title}
            </h2>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium" style={{ color: statusCfg.color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: statusCfg.color }} />
                {statusCfg.label}
              </span>
              <span className="text-[#DFCA9F]">|</span>
              <span className="tabular-nums font-medium text-[#4E2A0E]">
                ความก้าวหน้า: {effProgress !== null ? `${effProgress}%` : 'ยังไม่รายงาน (null)'}
              </span>
              <span className="text-[#DFCA9F]">|</span>
              <span
                className={
                  rag.level === 'red'
                    ? 'text-[#B91C1C] font-medium'
                    : rag.level === 'amber'
                    ? 'text-[#B45309] font-medium'
                    : rag.level === 'green'
                    ? 'text-[#15803D] font-medium'
                    : 'text-[#7C5D3E]'
                }
              >
                RAG: {rag.label}
              </span>
            </div>
          </div>

          <button
            onClick={closeTaskDrawer}
            aria-label="ปิดหน้าต่างรายละเอียดงาน"
            className="rounded-lg p-2 text-[#7C5D3E] hover:bg-[#EFE2C4]/60 hover:text-[#4E2A0E] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex items-center justify-between border-b border-[#EFE2C4] px-6 bg-white">
          <div className="flex items-center gap-5 overflow-x-auto">
            {[
              { id: 'details', label: 'รายละเอียด & Checklist' },
              { id: 'links', label: `งานย่อย & เชื่อมโยง (${subtasks.length + task.dependencyIds.length})` },
              { id: 'docs', label: `เอกสารแนบ (${linkedDocLinks.length})` },
              { id: 'comments', label: `ความเห็น (${task.comments.length})` },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`py-3 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                  tab === item.id
                    ? 'border-[#8C5214] text-[#8C5214]'
                    : 'border-transparent text-[#7C5D3E] hover:text-[#4E2A0E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 py-2 shrink-0">
            <button
              onClick={handleSendLineDraft}
              title="เตรียมร่างแจ้งเตือน LINE"
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#8C5214] hover:bg-[#8C5214]/10 transition-colors whitespace-nowrap"
            >
              <Send className="h-3.5 w-3.5" />
              ร่าง LINE
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {tab === 'details' && (
            <>
              {/* Title & Core Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">ชื่อแผนงาน / กิจกรรม</label>
                  <input
                    type="text"
                    disabled={!permissions.canEditTasks}
                    value={task.title}
                    onChange={(e) => updateTask(task.id, { title: e.target.value })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">กลุ่มงาน (Workstream)</label>
                  <select
                    disabled={!permissions.canEditTasks}
                    value={task.workstreamId}
                    onChange={(e) =>
                      updateTask(task.id, { workstreamId: e.target.value }, `ย้ายงาน ${task.id} ไปกลุ่ม ${e.target.value}`)
                    }
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  >
                    {state.workstreams
                      .filter((w) => !w.archivedAt || w.id === task.workstreamId)
                      .sort((a, b) => a.order - b.order)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.code} — {w.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">สถานะการดำเนินงาน</label>
                  <select
                    disabled={!permissions.canEditTasks}
                    value={task.statusId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      const st = state.statuses.find((s) => s.id === nextId);
                      const patch: Partial<Task> = { statusId: nextId };
                      if (st?.semanticState === 'unverified') patch.manualProgress = null;
                      else if (st?.semanticState === 'todo') patch.manualProgress = 0;
                      else if (st?.semanticState === 'done') patch.manualProgress = 100;
                      updateTask(task.id, patch, `เปลี่ยนสถานะงาน ${task.id} → ${st?.label ?? nextId}`);
                    }}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  >
                    {state.statuses
                      .filter((s) => s.active)
                      .sort((a, b) => a.order - b.order)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">ความสำคัญ (Priority)</label>
                  <select
                    disabled={!permissions.canEditTasks}
                    value={task.priorityId}
                    onChange={(e) => updateTask(task.id, { priorityId: e.target.value })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  >
                    {state.priorities
                      .filter((p) => p.active)
                      .sort((a, b) => a.rank - b.rank)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">น้ำหนักงาน (Weight)</label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    disabled={!permissions.canEditTasks}
                    value={task.weight}
                    onChange={(e) => updateTask(task.id, { weight: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm tabular-nums text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">วันที่เริ่ม (Start Date)</label>
                  <input
                    type="date"
                    disabled={!permissions.canEditTasks}
                    value={task.startDate ?? ''}
                    onChange={(e) => updateTask(task.id, { startDate: e.target.value || null })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm tabular-nums text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">กำหนดส่ง (Due Date)</label>
                  <input
                    type="date"
                    disabled={!permissions.canEditTasks}
                    value={task.dueDate ?? ''}
                    onChange={(e) => updateTask(task.id, { dueDate: e.target.value || null })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm tabular-nums text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>
              </div>

              {/* Progress Control */}
              <div className="rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#4E2A0E]">การรายงานความก้าวหน้า</span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#EFE2C4]/50 p-0.5 text-xs">
                    {[
                      { id: 'manual', label: 'ระบุ % เอง' },
                      { id: 'checklist', label: 'คำนวณจาก Checklist' },
                      { id: 'subtask_rollup', label: 'รวมจากงานย่อย' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        disabled={!permissions.canEditTasks}
                        onClick={() => updateTask(task.id, { progressMode: m.id as Task['progressMode'] })}
                        className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                          task.progressMode === m.id
                            ? 'bg-white text-[#8C5214] font-medium shadow-xs'
                            : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {task.progressMode === 'manual' && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#7C5D3E]">
                      <span>
                        ค่าที่รายงาน:{' '}
                        <strong className="text-[#4E2A0E] tabular-nums">
                          {task.manualProgress !== null ? `${task.manualProgress}%` : 'ยังไม่รายงาน (null)'}
                        </strong>
                      </span>
                      {permissions.canEditTasks && (
                        <button
                          onClick={() => updateTask(task.id, { manualProgress: null, statusId: 'status-unverified' })}
                          className="text-[#7C5D3E] underline hover:text-[#4E2A0E]"
                        >
                          ล้างกลับเป็นยังไม่รายงาน
                        </button>
                      )}
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      disabled={!permissions.canEditTasks}
                      value={task.manualProgress ?? 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        const nextStatusId =
                          val === 100
                            ? 'status-done'
                            : val > 0 && statusCfg.semanticState === 'unverified'
                            ? 'status-in-progress'
                            : val === 0 && statusCfg.semanticState === 'unverified'
                            ? 'status-todo'
                            : task.statusId;
                        updateTask(
                          task.id,
                          { manualProgress: val, statusId: nextStatusId },
                          `รายงานความก้าวหน้างาน ${task.id} เป็น ${val}%`
                        );
                      }}
                      className="w-full accent-[#8C5214]"
                    />
                  </div>
                )}

                {task.progressMode === 'checklist' && (
                  <p className="text-xs text-[#7C5D3E]">
                    สูตรคำนวณ: ผลรวมน้ำหนักข้อที่เสร็จ / น้ำหนักทั้งหมด ({task.checklist.filter((c) => c.done).length}/
                    {task.checklist.length} ข้อ) ={' '}
                    <strong className="text-[#4E2A0E] tabular-nums">
                      {effProgress !== null ? `${effProgress}%` : 'รอเพิ่มรายการ'}
                    </strong>
                  </p>
                )}

                {task.progressMode === 'subtask_rollup' && (
                  <p className="text-xs text-[#7C5D3E]">
                    คำนวณถ่วงน้ำหนักจากงานย่อยที่รายงานแล้ว ({subtasks.length} งานย่อย) เพื่อป้องกันการนับซ้ำ
                  </p>
                )}
              </div>

              {/* Director Attention Flag */}
              <div className="rounded-xl border border-[#EFE2C4] p-4 space-y-3">
                <label className="flex items-center gap-2.5 text-sm font-medium text-[#4E2A0E] cursor-pointer">
                  <input
                    type="checkbox"
                    disabled={!permissions.canEditTasks}
                    checked={task.needsDirectorDecision}
                    onChange={(e) =>
                      updateTask(
                        task.id,
                        { needsDirectorDecision: e.target.checked },
                        e.target.checked ? `ส่งงาน ${task.id} เข้าคิวรอ ผอ. ตัดสินใจ` : `นำงาน ${task.id} ออกจากคิวรอ ผอ. ตัดสินใจ`
                      )
                    }
                    className="h-4 w-4 rounded accent-[#8C5214]"
                  />
                  ติดธง “รอ ผอ. ตัดสินใจ / อนุมัติ” (แสดงในหน้า Director&apos;s Attention)
                </label>
                {task.needsDirectorDecision && (
                  <textarea
                    rows={2}
                    disabled={!permissions.canApproveDirector && !permissions.canEditTasks}
                    placeholder="บันทึกประเด็นที่ขออนุมัติ หรือมติตัดสินใจของผู้อำนวยการ..."
                    value={task.directorDecisionNote}
                    onChange={(e) => updateTask(task.id, { directorDecisionNote: e.target.value })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-xs text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none"
                  />
                )}
              </div>

              {/* Owners Assignment (Multi-Owner) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#4E2A0E]">ผู้รับผิดชอบ (มอบหมายได้หลายคน)</span>
                  <span className="text-xs text-[#7C5D3E]">บทบาทแนะนำจาก Seed: {task.suggestedRole || '—'}</span>
                </div>
                {state.people.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {state.people.map((person) => {
                      const assigned = task.ownerIds.includes(person.id);
                      return (
                        <button
                          key={person.id}
                          type="button"
                          disabled={!permissions.canEditTasks}
                          onClick={() => handleToggleOwner(person.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                            assigned
                              ? 'border-[#8C5214] bg-[#8C5214]/10 text-[#8C5214]'
                              : 'border-[#EFE2C4] bg-white text-[#7C5D3E] hover:border-[#8C5214]/50'
                          }`}
                        >
                          {assigned ? '✓ ' : '+ '}
                          {person.name}
                        </button>
                      );
                    })}
                  </div>
                ) : null}
                <p className="text-xs text-[#7C5D3E]">
                  สามารถเพิ่มรายชื่อคณะทำงานจริงเพิ่มเติมได้ที่เมนู &ldquo;คณะทำงานและภาคี&rdquo;
                </p>
              </div>

              {/* Meeting / Seed Metadata if present */}
              {(task.assignedOrganizationAsRecorded || task.reviewersAsRecorded || task.targetWindowAsRecorded) && (
                <div className="rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] p-4 text-xs space-y-1">
                  <div className="font-semibold text-[#6E3E0D]">ข้อมูลตามบันทึกหลักฐานต้นทาง ({task.sourceIds.join(', ')})</div>
                  {task.assignedOrganizationAsRecorded && (
                    <div>หน่วยงานตามมติ: <strong>{task.assignedOrganizationAsRecorded}</strong></div>
                  )}
                  {task.targetWindowAsRecorded && (
                    <div>กรอบเวลาตามมติ: <strong>{task.targetWindowAsRecorded}</strong></div>
                  )}
                  {task.calculatedReviewWindow && task.calculatedReviewWindow.length === 2 && (
                    <div>
                      ช่วงทบทวนคำนวณจากมติ: {formatThaiDate(task.calculatedReviewWindow[0])} –{' '}
                      {formatThaiDate(task.calculatedReviewWindow[1])} (ไม่ใช่หลักฐานว่าเสร็จหรือล่าช้าจริง)
                    </div>
                  )}
                  {task.reviewersAsRecorded && (
                    <div>ผู้ตรวจแบบตามมติ: <strong>{task.reviewersAsRecorded.join(', ')}</strong></div>
                  )}
                </div>
              )}

              {/* Next Action, Blocker, Description */}
              <div className="grid grid-cols-1 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">Next Action (ขั้นตอนถัดไป)</label>
                  <input
                    type="text"
                    disabled={!permissions.canEditTasks}
                    value={task.nextAction}
                    onChange={(e) => updateTask(task.id, { nextAction: e.target.value })}
                    placeholder="ระบุขั้นตอนถัดไปที่ชัดเจน..."
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">อุปสรรค / สิ่งที่รอข้อมูล (Blocker)</label>
                  <input
                    type="text"
                    disabled={!permissions.canEditTasks}
                    value={task.blocker}
                    onChange={(e) => updateTask(task.id, { blocker: e.target.value })}
                    placeholder="ระบุอุปสรรคหากติดปัญหา..."
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#7C5D3E] mb-1">รายละเอียด / วัตถุประสงค์ / ผลลัพธ์ที่ต้องการ</label>
                  <textarea
                    rows={3}
                    disabled={!permissions.canEditTasks}
                    value={task.description}
                    onChange={(e) => updateTask(task.id, { description: e.target.value })}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-sm text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none disabled:bg-[#FDF2D4]"
                  />
                </div>
              </div>

              {/* Checklist Section */}
              <div className="space-y-3 border-t border-[#EFE2C4] pt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
                    <CheckSquare className="h-4 w-4 text-[#8C5214]" />
                    ขั้นตอนย่อย (Weighted Checklist)
                  </h3>
                  <span className="text-xs text-[#7C5D3E] tabular-nums">
                    {task.checklist.filter((c) => c.done).length}/{task.checklist.length} รายการ
                  </span>
                </div>

                {task.checklist.length > 0 ? (
                  <ul className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4]">
                    {task.checklist.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm">
                        <label className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            disabled={!permissions.canEditTasks}
                            checked={item.done}
                            onChange={() => handleToggleChecklist(item.id)}
                            className="h-4 w-4 rounded accent-[#8C5214]"
                          />
                          <span className={item.done ? 'line-through text-[#7C5D3E]' : 'text-[#4E2A0E]'}>
                            {item.label}
                          </span>
                        </label>
                        <div className="flex items-center gap-2 shrink-0 text-xs text-[#7C5D3E] tabular-nums">
                          <span>น้ำหนัก {item.weight}</span>
                          {permissions.canEditTasks && (
                            <button
                              onClick={() => handleDeleteChecklist(item.id)}
                              className="p-1 text-[#7C5D3E] hover:text-[#B91C1C]"
                              aria-label="ลบขั้นตอน"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#7C5D3E]">ยังไม่มีรายการ Checklist ย่อย</p>
                )}

                {permissions.canEditTasks && (
                  <form onSubmit={handleAddChecklist} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newCheckLabel}
                      onChange={(e) => setNewCheckLabel(e.target.value)}
                      placeholder="เพิ่มขั้นตอนย่อย..."
                      className="flex-1 rounded-lg border border-[#EFE2C4] px-3 py-1.5 text-sm focus:border-[#8C5214] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={newCheckWeight}
                      onChange={(e) => setNewCheckWeight(e.target.value)}
                      title="น้ำหนัก"
                      className="w-16 rounded-lg border border-[#EFE2C4] px-2 py-1.5 text-sm tabular-nums text-center focus:border-[#8C5214] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-lg bg-[#8C5214] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      เพิ่ม
                    </button>
                  </form>
                )}
              </div>
            </>
          )}

          {tab === 'links' && (
            <div className="space-y-6">
              {/* Subtasks */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#4E2A0E]">งานย่อย (Subtasks)</h3>
                {subtasks.length > 0 ? (
                  <div className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4]">
                    {subtasks.map((st) => {
                      const sc = getStatusConfig(state, st.statusId);
                      const sp = getTaskEffectiveProgress(st, activeTasks, state.statuses);
                      return (
                        <button
                          key={st.id}
                          onClick={() => openTaskDrawer(st.id)}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#FFF9EB] transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#4E2A0E] truncate">{st.title}</div>
                            <div className="text-xs text-[#7C5D3E] font-mono">
                              {st.id} · {sc.label}
                            </div>
                          </div>
                          <span className="text-xs font-medium tabular-nums text-[#8C5214] shrink-0">
                            {sp !== null ? `${sp}%` : 'ยังไม่รายงาน'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[#7C5D3E]">ยังไม่มีงานย่อยภายใต้งานนี้</p>
                )}
                {permissions.canEditTasks && (
                  <form onSubmit={handleCreateSubtask} className="flex gap-2">
                    <input
                      type="text"
                      value={newSubtaskTitle}
                      onChange={(e) => setNewSubtaskTitle(e.target.value)}
                      placeholder="สร้างงานย่อยใหม่ภายใต้งานนี้..."
                      className="flex-1 rounded-lg border border-[#EFE2C4] px-3 py-2 text-sm focus:border-[#8C5214] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#8C5214] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
                    >
                      + เพิ่มงานย่อย
                    </button>
                  </form>
                )}
              </div>

              {/* Dependencies */}
              <div className="space-y-3 border-t border-[#EFE2C4] pt-4">
                <h3 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-[#8C5214]" />
                  งานที่ต้องทำก่อนหน้า (Dependencies)
                </h3>
                {task.dependencyIds.length > 0 ? (
                  <ul className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4]">
                    {task.dependencyIds.map((depId) => {
                      const depTask = state.tasks.find((t) => t.id === depId);
                      const depStatus = depTask ? getStatusConfig(state, depTask.statusId) : null;
                      return (
                        <li key={depId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                          <button
                            onClick={() => depTask && openTaskDrawer(depTask.id)}
                            className="text-left hover:underline min-w-0"
                          >
                            <span className="font-mono text-xs text-[#7C5D3E] mr-2">{depId}</span>
                            <span className="text-[#4E2A0E]">{depTask?.title ?? 'ไม่พบรายการ'}</span>
                            {depStatus && (
                              <span className="ml-2 text-xs" style={{ color: depStatus.color }}>
                                · {depStatus.label}
                              </span>
                            )}
                          </button>
                          {permissions.canEditTasks && (
                            <button
                              onClick={() => removeTaskDependency(task.id, depId)}
                              className="text-xs text-[#B91C1C] hover:underline shrink-0"
                            >
                              นำออก
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="text-xs text-[#7C5D3E]">ไม่มีเงื่อนไขงานก่อนหน้า</p>
                )}

                {permissions.canEditTasks && (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <select
                        value={newDepId}
                        onChange={(e) => {
                          setNewDepId(e.target.value);
                          setDepError('');
                        }}
                        className="flex-1 rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-xs text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none"
                      >
                        <option value="">เลือกงานก่อนหน้า (Predecessor)...</option>
                        {activeTasks
                          .filter((t) => t.id !== task.id && !task.dependencyIds.includes(t.id))
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              [{t.id}] {t.title}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleAddDep}
                        className="rounded-lg border border-[#8C5214] px-3 py-2 text-xs font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
                      >
                        เชื่อมงาน
                      </button>
                    </div>
                    {depError && <p className="text-xs text-[#B91C1C]">{depError}</p>}
                  </div>
                )}
              </div>

              {/* Linked Calendar Events */}
              <div className="space-y-2 border-t border-[#EFE2C4] pt-4">
                <h3 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#B87414]" />
                  กำหนดการปฏิทินที่เชื่อมโยง ({linkedEvents.length})
                </h3>
                {linkedEvents.length > 0 ? (
                  <ul className="space-y-2">
                    {linkedEvents.map((ev) => (
                      <li key={ev.id} className="rounded-lg border border-[#EFE2C4] px-3.5 py-2.5 text-xs">
                        <div className="font-medium text-[#4E2A0E]">{ev.title}</div>
                        <div className="text-[#7C5D3E] mt-0.5">
                          {formatThaiDate(ev.start)} · แหล่งที่มา: {ev.sourceCalendarName} (กำหนดการเท่านั้น ไม่เท่ากับเสร็จงาน)
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[#7C5D3E]">ยังไม่มีกำหนดการปฏิทินที่เชื่อมกับงานนี้</p>
                )}
              </div>
            </div>
          )}

          {tab === 'docs' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
                  <FileText className="h-4 w-4 text-[#8C5214]" />
                  เอกสารและหลักฐานที่เชื่อมโยง
                </h3>
                <button
                  onClick={() => {
                    closeTaskDrawer();
                    setActiveNav('documents');
                  }}
                  className="text-xs font-medium text-[#8C5214] hover:underline"
                >
                  ไปที่ Document Center →
                </button>
              </div>

              {linkedDocLinks.length > 0 ? (
                <ul className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4]">
                  {linkedDocLinks.map((lnk) => {
                    const doc = state.documents.find((d) => d.id === lnk.documentId);
                    if (!doc) return null;
                    return (
                      <li key={lnk.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                        <div className="min-w-0">
                          <div className="font-medium text-[#4E2A0E] truncate">{doc.title}</div>
                          <div className="text-xs text-[#7C5D3E]">
                            {doc.version} · {doc.visibility} · {doc.storageProvider === 'indexeddb_blob' ? 'ไฟล์อัปโหลดจริง' : doc.storageProvider === 'external_url' ? 'ลิงก์ภายนอก' : 'ดัชนีอ้างอิง'}
                          </div>
                        </div>
                        {permissions.canEditTasks && (
                          <button
                            onClick={() => unlinkDocument(lnk.id)}
                            className="text-xs text-[#B91C1C] hover:underline shrink-0"
                          >
                            ยกเลิกเชื่อม
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="text-xs text-[#7C5D3E]">ยังไม่มีเอกสารที่เชื่อมโยงกับงานนี้</p>
              )}

              {permissions.canEditTasks && (
                <div className="flex gap-2 pt-2">
                  <select
                    value={selectedDocToLink}
                    onChange={(e) => setSelectedDocToLink(e.target.value)}
                    className="flex-1 rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 text-xs text-[#4E2A0E] focus:border-[#8C5214] focus:outline-none"
                  >
                    <option value="">เลือกเอกสารที่มีอยู่ใน Document Center เพื่อเชื่อมโยง...</option>
                    {state.documents
                      .filter((d) => !d.archivedAt)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({d.version})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedDocToLink}
                    onClick={() => {
                      if (!selectedDocToLink) return;
                      linkDocument(selectedDocToLink, 'task', task.id);
                      setSelectedDocToLink('');
                    }}
                    className="rounded-lg bg-[#8C5214] px-3 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] disabled:opacity-40 whitespace-nowrap"
                  >
                    เชื่อมเอกสาร
                  </button>
                </div>
              )}
            </div>
          )}

          {tab === 'comments' && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#4E2A0E] flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-[#8C5214]" />
                บันทึกความเห็นและการติดตาม
              </h3>

              {task.comments.length > 0 ? (
                <ul className="space-y-3">
                  {task.comments.map((c) => (
                    <li key={c.id} className="rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] p-3.5 text-sm">
                      <div className="flex items-center justify-between text-xs text-[#7C5D3E] mb-1">
                        <span className="font-medium text-[#4E2A0E]">{c.authorName}</span>
                        <span className="tabular-nums">{formatThaiDateTime(c.createdAt)}</span>
                      </div>
                      <p className="text-[#4E2A0E] whitespace-pre-wrap">{c.text}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-[#7C5D3E]">ยังไม่มีบันทึกความเห็นในรายการงานนี้</p>
              )}

              {permissions.canEditTasks && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newComment.trim()) return;
                    addTaskComment(task.id, newComment);
                    setNewComment('');
                  }}
                  className="space-y-2"
                >
                  <textarea
                    rows={3}
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder="พิมพ์ความเห็น อัปเดตหน้างาน หรือคำสั่งการ..."
                    className="w-full rounded-lg border border-[#EFE2C4] px-3 py-2 text-sm focus:border-[#8C5214] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-[#8C5214] px-4 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D]"
                  >
                    บันทึกความเห็น
                  </button>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions — No permanent delete in Workspace! Archive only per Master Brief 4.3 */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EFE2C4] bg-[#FFF9EB] px-6 py-3 text-xs">
          <span className="text-[#7C5D3E] tabular-nums">
            อัปเดตล่าสุด: {formatThaiDateTime(task.updatedAt)}
          </span>
          {permissions.canEditTasks && (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  const copy = duplicateTask(task.id);
                  if (copy) openTaskDrawer(copy.id);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5 font-medium text-[#4E2A0E] hover:bg-[#FDF2D4]"
              >
                <Copy className="h-3.5 w-3.5" />
                ทำสำเนา
              </button>
              <button
                onClick={() => archiveTask(task.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5 font-medium text-[#B45309] hover:bg-[#FEF3C7]/40"
              >
                <Archive className="h-3.5 w-3.5" />
                เก็บถาวร (Archive)
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
