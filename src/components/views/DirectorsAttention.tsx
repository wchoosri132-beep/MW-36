import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Send } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  formatThaiDate,
  formatThaiDateTime,
  getStatusConfig,
  getTaskEffectiveProgress,
  getTaskScheduleFlag,
} from '../../services/progressEngine';

type AttentionFilter = 'decisions' | 'review_queue' | 'issues' | 'unverified';

export const DirectorsAttention: React.FC = () => {
  const {
    state,
    metrics,
    permissions,
    openTaskDrawer,
    updateTask,
    updateReviewQueueItem,
    createOutboxDraft,
    setActiveNav,
    notify,
  } = useHub();

  const [tab, setTab] = useState<AttentionFilter>('decisions');
  const [resolutionDrafts, setResolutionDrafts] = useState<Record<string, string>>({});

  const activeTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) => !t.archivedAt && getStatusConfig(state, t.statusId).semanticState !== 'cancelled'
      ),
    [state]
  );

  const decisionTasks = useMemo(
    () =>
      activeTasks.filter(
        (t) => t.needsDirectorDecision && getStatusConfig(state, t.statusId).semanticState !== 'done'
      ),
    [activeTasks, state]
  );

  const issueTasks = useMemo(
    () =>
      activeTasks.filter((t) => {
        const sem = getStatusConfig(state, t.statusId).semanticState;
        const sched = getTaskScheduleFlag(t, sem, metrics.todayISO);
        return sem === 'blocked' || sched === 'overdue' || sched === 'due_today' || sched === 'due_soon';
      }),
    [activeTasks, metrics.todayISO, state]
  );

  const unverifiedTasks = useMemo(
    () => activeTasks.filter((t) => getStatusConfig(state, t.statusId).semanticState === 'unverified'),
    [activeTasks, state]
  );

  const handleRequestProgressLine = (taskId: string, title: string, wsId: string) => {
    const wsName = state.workstreams.find((w) => w.id === wsId)?.name ?? wsId;
    const msg = [
      `【ขออัปเดตงาน | ผอ.รพ.แม่วาง】`,
      `เรื่อง: ${title}`,
      `ฝ่าย: ${wsName}`,
      `รบกวนรายงานความคืบหน้าหรือปัญหาที่พบในระบบ 36 ปี รพ.แม่วาง ครับ`,
    ].join('\n');
    createOutboxDraft({
      destinationId: 'line-dest-working',
      recordType: 'task',
      recordId: taskId,
      messagePreview: msg,
    });
    setActiveNav('line');
  };

  const handleDirectorApproveTask = (taskId: string, title: string) => {
    if (!permissions.canApproveDirector) {
      notify('กรุณาเลือกมุมมอง "ผู้อำนวยการ" ที่มุมขวาบนเพื่อกดอนุมัติ', 'warning');
      return;
    }
    updateTask(
      taskId,
      {
        needsDirectorDecision: false,
        directorDecisionNote: `อนุมัติ/รับทราบโดย ${state.activeActorName} เมื่อ ${formatThaiDateTime(new Date().toISOString())}`,
        statusId: 'status-in-progress',
      },
      `ผอ. อนุมัติและรับทราบงาน "${title}"`
    );
    notify(`อนุมัติเรื่อง "${title}" เรียบร้อยแล้ว`, 'success');
  };

  const renderTaskCard = (task: (typeof activeTasks)[number]) => {
    const status = getStatusConfig(state, task.statusId);
    const ws = state.workstreams.find((w) => w.id === task.workstreamId);
    const eff = getTaskEffectiveProgress(task, activeTasks, state.statuses);
    const sched = getTaskScheduleFlag(task, status.semanticState, metrics.todayISO);
    const owners = task.ownerIds.map((id) => state.people.find((p) => p.id === id)?.name ?? id);

    return (
      <div
        key={task.id}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 px-5 py-4 hover:bg-[#FFFBF0] transition-colors"
      >
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C5D3E]">
            <span className="font-semibold text-[#9A5B13]">{ws?.name ?? task.workstreamId}</span>
            <span>·</span>
            <span style={{ color: status.color }} className="font-medium">
              {status.label}
            </span>
            {sched === 'overdue' && (
              <>
                <span>·</span>
                <span className="text-[#DC2626] font-semibold">เกินกำหนด ({formatThaiDate(task.dueDate)})</span>
              </>
            )}
          </div>

          <button
            onClick={() => openTaskDrawer(task.id)}
            className="text-left font-display text-base font-bold text-[#4E2A0E] hover:text-[#8C5214] leading-snug"
          >
            {task.title}
          </button>

          <div className="text-xs text-[#7C5D3E] flex flex-wrap gap-x-4 gap-y-1">
            <span>ผู้รับผิดชอบ: {owners.length > 0 ? owners.join(', ') : task.suggestedRole || 'ยังไม่ระบุ'}</span>
            <span>ความคืบหน้า: {eff !== null ? `${eff}%` : 'ยังไม่รายงาน'}</span>
            {task.blocker && <span className="text-[#DC2626]">ติดปัญหา: {task.blocker}</span>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {task.needsDirectorDecision && (
            <button
              onClick={() => handleDirectorApproveTask(task.id, task.title)}
              disabled={!permissions.canApproveDirector}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] disabled:opacity-40 whitespace-nowrap"
            >
              <CheckCircle2 className="h-4 w-4 text-[#FDE68A]" />
              อนุมัติ / รับทราบ
            </button>
          )}
          <button
            onClick={() => handleRequestProgressLine(task.id, task.title, task.workstreamId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D3AD] bg-white px-3.5 py-2 text-xs font-medium text-[#4E2A0E] hover:bg-[#FFF6DD] whitespace-nowrap"
          >
            <Send className="h-3.5 w-3.5 text-[#9A5B13]" />
            ทักถามทาง LINE
          </button>
          <button
            onClick={() => openTaskDrawer(task.id)}
            className="rounded-xl border border-[#EFE2C4] bg-[#FFFBF0] px-3.5 py-2 text-xs font-medium text-[#8C5214] hover:bg-[#FDE9B2]/60 whitespace-nowrap"
          >
            รายละเอียด
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#4E2A0E]">เรื่องรอ ผอ. พิจารณาและอนุมัติ</h1>
          <p className="mt-1 text-sm text-[#7C5D3E]">
            รวมเรื่องสำคัญที่ต้องการคำตัดสินใจ กดอนุมัติหรือทักถามคณะทำงานได้ทันที
          </p>
        </div>
      </div>

      {/* Simple 4 Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#EFE2C4] bg-white p-1.5">
        {[
          { id: 'decisions', label: `รออนุมัติ (${decisionTasks.length})` },
          { id: 'review_queue', label: `12 ประเด็นตั้งต้น (${metrics.unresolvedReviewQueueCount})` },
          { id: 'issues', label: `งานติดปัญหา / ใกล้ครบกำหนด (${issueTasks.length})` },
          { id: 'unverified', label: `รอรายงานผล (${unverifiedTasks.length})` },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as AttentionFilter)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-[#8C5214] text-white'
                : 'text-[#7C5D3E] hover:bg-[#FFF6DD] hover:text-[#4E2A0E]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'review_queue' ? (
        <div className="rounded-2xl border border-[#EFE2C4] bg-white divide-y divide-[#F4E9CE] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#FFF9EB] flex items-center justify-between">
            <span className="text-sm font-bold text-[#4E2A0E] flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-[#B87414]" />
              12 ประเด็นสำคัญที่รอคำยืนยันเริ่มต้น
            </span>
            <span className="text-xs font-medium text-[#7C5D3E] tabular-nums">
              ยืนยันแล้ว {state.reviewQueue.length - metrics.unresolvedReviewQueueCount}/{state.reviewQueue.length}
            </span>
          </div>
          {state.reviewQueue.map((q) => {
            const ws = state.workstreams.find((w) => w.id === q.workstreamId);
            return (
              <div key={q.id} className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="text-xs text-[#7C5D3E] flex items-center gap-2">
                    <span className="font-semibold text-[#9A5B13]">{ws?.name ?? q.workstreamId}</span>
                    <span>·</span>
                    <span
                      className={
                        q.state === 'resolved'
                          ? 'font-semibold text-[#15803D]'
                          : 'font-semibold text-[#B45309]'
                      }
                    >
                      {q.state === 'resolved' ? 'ยืนยันเรียบร้อย' : 'รอตัดสินใจ'}
                    </span>
                  </div>
                  <div className="text-sm font-semibold text-[#3B2313]">{q.title}</div>
                  {q.resolutionNote && (
                    <div className="text-xs text-[#15803D]">
                      มติ: {q.resolutionNote} {q.resolvedBy ? `(${q.resolvedBy})` : ''}
                    </div>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <input
                    type="text"
                    disabled={!permissions.canApproveDirector}
                    placeholder="บันทึกมติสั้นๆ..."
                    value={resolutionDrafts[q.id] ?? q.resolutionNote}
                    onChange={(e) => setResolutionDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    className="rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] px-3 py-2 text-xs focus:border-[#C88A1E] focus:outline-none disabled:bg-[#FAF3E0]"
                  />
                  {q.state !== 'resolved' ? (
                    <button
                      disabled={!permissions.canApproveDirector}
                      onClick={() =>
                        updateReviewQueueItem(q.id, {
                          state: 'resolved',
                          resolutionNote: resolutionDrafts[q.id] || 'ยืนยันและรับทราบตามมติผู้บริหาร',
                        })
                      }
                      className="rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] disabled:opacity-40 whitespace-nowrap"
                    >
                      ยืนยันมติ
                    </button>
                  ) : (
                    <button
                      disabled={!permissions.canApproveDirector}
                      onClick={() => updateReviewQueueItem(q.id, { state: 'needs_review' })}
                      className="rounded-xl border border-[#E5D3AD] px-3.5 py-2 text-xs text-[#7C5D3E] hover:bg-[#FFF6DD] whitespace-nowrap"
                    >
                      แก้ไขใหม่
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-[#EFE2C4] bg-white divide-y divide-[#F4E9CE] overflow-hidden">
          {(() => {
            const list =
              tab === 'decisions'
                ? decisionTasks
                : tab === 'issues'
                ? issueTasks
                : unverifiedTasks;

            if (list.length === 0) {
              return (
                <div className="px-6 py-12 text-center text-sm text-[#7C5D3E]">
                  ไม่มีรายการค้างในหมวดนี้
                </div>
              );
            }
            return list.map(renderTaskCard);
          })()}
        </div>
      )}
    </div>
  );
};
