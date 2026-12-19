import type {
  CalendarEvent,
  HubState,
  SemanticState,
  Task,
  TaskStatusConfig,
  Workstream,
} from '../types/mw36';

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

/**
 * Returns today's YYYY-MM-DD strictly in Asia/Bangkok without UTC shift bugs.
 */
export function getBangkokTodayISO(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Parses YYYY-MM-DD safely as local calendar day integer (days since epoch) without timezone drift.
 */
export function parseDateOnlyToDayNumber(isoDate: string): number {
  const part = isoDate.slice(0, 10);
  const [y, m, d] = part.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86400000);
}

export function diffDaysDateOnly(fromISO: string, toISO: string): number {
  return parseDateOnlyToDayNumber(toISO) - parseDateOnlyToDayNumber(fromISO);
}

export function addDaysDateOnly(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatThaiDate(isoDate: string | null | undefined, fullMonth = false): string {
  if (!isoDate) return 'ยังไม่กำหนด';
  const part = isoDate.slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(part);
  if (!match) return isoDate;
  const yearBE = Number(match[1]) + 543;
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = fullMonth ? THAI_MONTHS_FULL[monthIdx] : THAI_MONTHS_SHORT[monthIdx];
  return `${day} ${monthName} ${yearBE}`;
}

export function formatThaiDateTime(isoDateTime: string | null | undefined): string {
  if (!isoDateTime) return '—';
  const dt = new Date(isoDateTime);
  if (Number.isNaN(dt.getTime())) return isoDateTime;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(dt);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  const yearBE = Number(get('year')) + 543;
  const monthIdx = Number(get('month')) - 1;
  const day = Number(get('day'));
  return `${day} ${THAI_MONTHS_SHORT[monthIdx]} ${yearBE} ${get('hour')}:${get('minute')} น.`;
}

/**
 * Formats Google Calendar event date/time accurately handling exclusive all-day end dates.
 */
export function formatCalendarEventSchedule(ev: CalendarEvent): { dateLabel: string; timeLabel: string; inclusiveEndDate: string } {
  const startDate = ev.start.slice(0, 10);
  if (ev.allDay) {
    // Exclusive end date in Calendar seed: 2027-03-06 -> 2027-03-08 means 6–7 Mar 2027
    const endRaw = ev.end.slice(0, 10);
    const inclusiveEnd = diffDaysDateOnly(startDate, endRaw) > 0 ? addDaysDateOnly(endRaw, -1) : startDate;
    if (inclusiveEnd === startDate) {
      return {
        dateLabel: formatThaiDate(startDate),
        timeLabel: 'ทั้งวัน',
        inclusiveEndDate: inclusiveEnd,
      };
    }
    const [sy, sm, sd] = startDate.split('-').map(Number);
    const [ey, em, ed] = inclusiveEnd.split('-').map(Number);
    if (sy === ey && sm === em) {
      return {
        dateLabel: `${sd}–${ed} ${THAI_MONTHS_SHORT[sm - 1]} ${sy + 543}`,
        timeLabel: 'ทั้งวัน',
        inclusiveEndDate: inclusiveEnd,
      };
    }
    return {
      dateLabel: `${formatThaiDate(startDate)} – ${formatThaiDate(inclusiveEnd)}`,
      timeLabel: 'ทั้งวัน',
      inclusiveEndDate: inclusiveEnd,
    };
  }

  const startTime = ev.start.includes('T') ? ev.start.slice(11, 16) : '';
  const endTime = ev.end.includes('T') ? ev.end.slice(11, 16) : '';
  return {
    dateLabel: formatThaiDate(startDate),
    timeLabel: startTime && endTime ? `${startTime}–${endTime} น.` : 'ตามเวลาที่ระบุ',
    inclusiveEndDate: ev.end.slice(0, 10),
  };
}

export function formatTHB(amount: number | null | undefined, showDecimals = false): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'ยังไม่รายงาน';
  }
  return new Intl.NumberFormat('th-TH', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(amount) + ' บาท';
}

export function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getStatusConfig(state: HubState, statusId: string): TaskStatusConfig {
  return (
    state.statuses.find((s) => s.id === statusId) ?? {
      id: statusId,
      label: 'รอตรวจสอบ',
      color: '#64748B',
      order: 1,
      semanticState: 'unverified',
      active: true,
    }
  );
}

/**
 * Single Source of Truth Task Effective Progress (Master Brief Section 6):
 * - unverified => null (never 0% or 100%)
 * - todo => 0
 * - done => 100
 * - cancelled => null (excluded from active denominator)
 * - parent task with active leaf children => weighted rollup from children (avoids double count)
 * - checklist mode with positive total weight => sum(done weight) / sum(total weight) * 100
 * - otherwise manualProgress (may still be null if not reported)
 */
export function getTaskEffectiveProgress(
  task: Task,
  allActiveTasks: Task[],
  statuses: TaskStatusConfig[]
): number | null {
  const status = statuses.find((s) => s.id === task.statusId);
  const semantic: SemanticState = status?.semanticState ?? 'unverified';

  if (semantic === 'cancelled') return null;

  // Check if task has active children (leaf rollup prevents double counting)
  const children = allActiveTasks.filter(
    (t) =>
      t.parentTaskId === task.id &&
      !t.archivedAt &&
      (statuses.find((s) => s.id === t.statusId)?.semanticState ?? 'unverified') !== 'cancelled'
  );

  if (children.length > 0 && task.progressMode === 'subtask_rollup') {
    let weightedSum = 0;
    let reportedWeight = 0;
    for (const child of children) {
      const cp = getTaskEffectiveProgress(child, allActiveTasks, statuses);
      if (cp !== null) {
        const w = child.weight > 0 ? child.weight : 1;
        weightedSum += cp * w;
        reportedWeight += w;
      }
    }
    return reportedWeight > 0 ? Math.round((weightedSum / reportedWeight) * 10) / 10 : null;
  }

  if (semantic === 'unverified') return null;
  if (semantic === 'done') return 100;
  if (semantic === 'todo') return 0;

  if (task.progressMode === 'checklist' && task.checklist.length > 0) {
    const totalW = task.checklist.reduce((s, c) => s + (c.weight > 0 ? c.weight : 1), 0);
    if (totalW > 0) {
      const doneW = task.checklist
        .filter((c) => c.done)
        .reduce((s, c) => s + (c.weight > 0 ? c.weight : 1), 0);
      return Math.round((doneW / totalW) * 1000) / 10;
    }
  }

  if (task.manualProgress !== null && task.manualProgress !== undefined) {
    return Math.max(0, Math.min(100, task.manualProgress));
  }
  return null;
}

export type ScheduleFlag = 'none' | 'overdue' | 'due_today' | 'due_soon' | 'on_track';

export function getTaskScheduleFlag(
  task: Task,
  semantic: SemanticState,
  todayISO: string
): ScheduleFlag {
  if (!task.dueDate || semantic === 'done' || semantic === 'cancelled') return 'none';
  const diff = diffDaysDateOnly(todayISO, task.dueDate);
  if (diff < 0) return 'overdue';
  if (diff === 0) return 'due_today';
  if (diff <= 7) return 'due_soon';
  return 'on_track';
}

export type RagLevel = 'red' | 'amber' | 'green' | 'gray';

export function getTaskRag(
  task: Task,
  semantic: SemanticState,
  todayISO: string
): { level: RagLevel; label: string } {
  const sched = getTaskScheduleFlag(task, semantic, todayISO);
  if (semantic === 'done') return { level: 'green', label: 'เสร็จสิ้น' };
  if (semantic === 'cancelled') return { level: 'gray', label: 'ยกเลิก' };
  if (sched === 'overdue') return { level: 'red', label: 'ล่าช้าเกินกำหนด' };
  if (semantic === 'blocked') return { level: 'amber', label: 'ติดปัญหา/รอข้อมูล' };
  if (sched === 'due_today' || sched === 'due_soon') return { level: 'amber', label: sched === 'due_today' ? 'ครบกำหนดวันนี้' : 'ใกล้ครบกำหนด' };
  if (semantic === 'unverified') return { level: 'gray', label: 'รอตรวจสอบ' };
  if (semantic === 'review') return { level: 'amber', label: 'รออนุมัติ' };
  if (semantic === 'in_progress') return { level: 'green', label: 'ตามแผน' };
  return { level: 'gray', label: 'ยังไม่เริ่ม' };
}

export interface WorkstreamMetrics {
  workstream: Workstream;
  totalActiveTasks: number;
  reportedTasksCount: number;
  doneCount: number;
  inProgressCount: number;
  todoCount: number;
  blockedCount: number;
  reviewCount: number;
  unverifiedCount: number;
  overdueCount: number;
  directorDecisionCount: number;
  progress: number | null; // null if 0 reported
  coveragePct: number; // 0..100
  reportedWeight: number;
  totalWeight: number;
  rag: { level: RagLevel; label: string };
}

export interface ProjectDashboardMetrics {
  todayISO: string;
  countdownDays: number;
  totalActiveTasks: number;
  reportedTasksCount: number;
  doneCount: number;
  inProgressCount: number;
  todoCount: number;
  blockedCount: number;
  reviewCount: number;
  unverifiedCount: number;
  overdueCount: number;
  dueTodayCount: number;
  dueSoonCount: number;
  directorDecisionCount: number;
  unresolvedReviewQueueCount: number;
  overallProgress: number | null;
  overallCoveragePct: number;
  workstreamMetrics: WorkstreamMetrics[];
  verifiedIncomeTHB: number | null;
  verifiedExpenseTHB: number | null;
  verifiedNetTHB: number | null;
  pendingTransactionsCount: number;
  pledgeTotalTHB: number | null;
}

export function computeDashboardMetrics(state: HubState): ProjectDashboardMetrics {
  const todayISO = getBangkokTodayISO();
  const countdownDays = diffDaysDateOnly(todayISO, state.project.eventDate);

  // Exclude archived and cancelled tasks from active denominator
  const nonArchivedTasks = state.tasks.filter((t) => !t.archivedAt);
  const activeTasks = nonArchivedTasks.filter((t) => {
    const sem = getStatusConfig(state, t.statusId).semanticState;
    return sem !== 'cancelled';
  });

  // Identify leaf tasks so parent tasks are never double-counted
  const parentIdsWithActiveChildren = new Set<string>();
  for (const t of activeTasks) {
    if (t.parentTaskId) parentIdsWithActiveChildren.add(t.parentTaskId);
  }
  const leafActiveTasks = activeTasks.filter((t) => !parentIdsWithActiveChildren.has(t.id));

  let totalReportedCount = 0;
  let totalDone = 0;
  let totalInProgress = 0;
  let totalTodo = 0;
  let totalBlocked = 0;
  let totalReview = 0;
  let totalUnverified = 0;
  let totalOverdue = 0;
  let totalDueToday = 0;
  let totalDueSoon = 0;
  let totalDirectorDecision = 0;

  const activeWorkstreams = state.workstreams
    .filter((w) => !w.archivedAt && w.active)
    .sort((a, b) => a.order - b.order);

  const workstreamMetrics: WorkstreamMetrics[] = activeWorkstreams.map((ws) => {
    const wsTasks = leafActiveTasks.filter((t) => t.workstreamId === ws.id);
    let reportedCount = 0;
    let doneCount = 0;
    let inProgressCount = 0;
    let todoCount = 0;
    let blockedCount = 0;
    let reviewCount = 0;
    let unverifiedCount = 0;
    let overdueCount = 0;
    let directorDecisionCount = 0;
    let weightedProgressSum = 0;
    let reportedWeight = 0;
    let totalWeight = 0;

    for (const t of wsTasks) {
      const sem = getStatusConfig(state, t.statusId).semanticState;
      const w = t.weight > 0 ? t.weight : 1;
      totalWeight += w;

      if (sem === 'done') doneCount++;
      else if (sem === 'in_progress') inProgressCount++;
      else if (sem === 'todo') todoCount++;
      else if (sem === 'blocked') blockedCount++;
      else if (sem === 'review') reviewCount++;
      else if (sem === 'unverified') unverifiedCount++;

      const sched = getTaskScheduleFlag(t, sem, todayISO);
      if (sched === 'overdue') overdueCount++;
      if (sched === 'due_today') totalDueToday++;
      if (sched === 'due_soon') totalDueSoon++;
      if (t.needsDirectorDecision && sem !== 'done') directorDecisionCount++;

      const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
      if (eff !== null) {
        reportedCount++;
        reportedWeight += w;
        weightedProgressSum += eff * w;
      }
    }

    totalReportedCount += reportedCount;
    totalDone += doneCount;
    totalInProgress += inProgressCount;
    totalTodo += todoCount;
    totalBlocked += blockedCount;
    totalReview += reviewCount;
    totalUnverified += unverifiedCount;
    totalOverdue += overdueCount;
    totalDirectorDecision += directorDecisionCount;

    const progress =
      reportedWeight > 0 ? Math.round((weightedProgressSum / reportedWeight) * 10) / 10 : null;
    const coveragePct = totalWeight > 0 ? Math.round((reportedWeight / totalWeight) * 100) : 0;

    let rag: { level: RagLevel; label: string } = { level: 'gray', label: 'ยังไม่รายงาน' };
    if (overdueCount > 0) rag = { level: 'red', label: `ล่าช้า ${overdueCount} งาน` };
    else if (blockedCount > 0) rag = { level: 'amber', label: `ติดปัญหา ${blockedCount} งาน` };
    else if (progress !== null) {
      rag = progress === 100 && coveragePct === 100
        ? { level: 'green', label: 'เสร็จครบถ้วน' }
        : { level: 'green', label: 'กำลังติดตาม' };
    }

    return {
      workstream: ws,
      totalActiveTasks: wsTasks.length,
      reportedTasksCount: reportedCount,
      doneCount,
      inProgressCount,
      todoCount,
      blockedCount,
      reviewCount,
      unverifiedCount,
      overdueCount,
      directorDecisionCount,
      progress,
      coveragePct,
      reportedWeight,
      totalWeight,
      rag,
    };
  });

  // Overall Project Progress: weighted average of Workstreams that have reported progress
  let wsWeightedSum = 0;
  let wsReportedWeight = 0;
  let wsTotalWeight = 0;
  for (const wm of workstreamMetrics) {
    const ww = wm.workstream.weight > 0 ? wm.workstream.weight : 1;
    wsTotalWeight += ww;
    if (wm.progress !== null) {
      wsWeightedSum += wm.progress * ww;
      wsReportedWeight += ww;
    }
  }

  const overallProgress =
    wsReportedWeight > 0 ? Math.round((wsWeightedSum / wsReportedWeight) * 10) / 10 : null;
  const overallCoveragePct =
    leafActiveTasks.length > 0 ? Math.round((totalReportedCount / leafActiveTasks.length) * 100) : 0;

  // Finance verified totals ONLY (never includes financialScenarios drafts!)
  const verifiedIncomeTx = state.transactions.filter(
    (tx) => tx.type === 'income' && (tx.verificationStatus === 'verified' || tx.verificationStatus === 'approved')
  );
  const verifiedExpenseTx = state.transactions.filter(
    (tx) => tx.type === 'expense' && (tx.verificationStatus === 'verified' || tx.verificationStatus === 'approved')
  );
  const pledgeTx = state.transactions.filter(
    (tx) => tx.type === 'pledge' && tx.verificationStatus !== 'rejected'
  );
  const pendingTransactionsCount = state.transactions.filter(
    (tx) => tx.verificationStatus === 'pending_verification'
  ).length;

  const verifiedIncomeTHB =
    verifiedIncomeTx.length > 0
      ? verifiedIncomeTx.reduce((sum, tx) => sum + tx.amountTHB, 0)
      : null;
  const verifiedExpenseTHB =
    verifiedExpenseTx.length > 0
      ? verifiedExpenseTx.reduce((sum, tx) => sum + tx.amountTHB, 0)
      : null;
  const verifiedNetTHB =
    verifiedIncomeTHB !== null || verifiedExpenseTHB !== null
      ? (verifiedIncomeTHB ?? 0) - (verifiedExpenseTHB ?? 0)
      : null;
  const pledgeTotalTHB =
    pledgeTx.length > 0 ? pledgeTx.reduce((sum, tx) => sum + tx.amountTHB, 0) : null;

  return {
    todayISO,
    countdownDays,
    totalActiveTasks: leafActiveTasks.length,
    reportedTasksCount: totalReportedCount,
    doneCount: totalDone,
    inProgressCount: totalInProgress,
    todoCount: totalTodo,
    blockedCount: totalBlocked,
    reviewCount: totalReview,
    unverifiedCount: totalUnverified,
    overdueCount: totalOverdue,
    dueTodayCount: totalDueToday,
    dueSoonCount: totalDueSoon,
    directorDecisionCount: totalDirectorDecision,
    unresolvedReviewQueueCount: state.reviewQueue.filter((q) => q.state !== 'resolved').length,
    overallProgress,
    overallCoveragePct,
    workstreamMetrics,
    verifiedIncomeTHB,
    verifiedExpenseTHB,
    verifiedNetTHB,
    pendingTransactionsCount,
    pledgeTotalTHB,
  };
}

/**
 * Cycle detection for task dependencies (prevents A -> B -> A cycles).
 */
export function wouldCreateDependencyCycle(
  taskId: string,
  newPredecessorId: string,
  tasks: Task[]
): boolean {
  if (taskId === newPredecessorId) return true;
  const visited = new Set<string>();
  const stack = [newPredecessorId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === taskId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const t = tasks.find((x) => x.id === current);
    if (t) {
      for (const dep of t.dependencyIds) {
        stack.push(dep);
      }
    }
  }
  return false;
}

/**
 * Computes Critical Path ONLY when tasks have both valid dates/durations and dependency chains.
 * Never fabricates a critical path when dates are missing!
 */
export function computeRealCriticalPath(tasks: Task[]): {
  available: boolean;
  reason: string;
  taskIds: string[];
  totalDurationDays: number;
} {
  const scheduled = tasks.filter((t) => !t.archivedAt && t.startDate && t.dueDate);
  const scheduledMap = new Map(scheduled.map((t) => [t.id, t]));
  const scheduledWithDeps = scheduled.filter((t) =>
    t.dependencyIds.some((d) => scheduledMap.has(d))
  );

  if (scheduledWithDeps.length === 0) {
    return {
      available: false,
      reason:
        'ยังไม่คำนวณ Critical Path เนื่องจากงานที่มี Dependency ยังไม่มีวันเริ่มต้นและวันครบกำหนดครบทั้งห่วงโซ่ (ระบบจะไม่สร้างเส้นวิกฤติสมมติ)',
      taskIds: [],
      totalDurationDays: 0,
    };
  }

  // Longest duration path over scheduled DAG
  const memo = new Map<string, { duration: number; path: string[] }>();
  const dfs = (id: string, visiting: Set<string>): { duration: number; path: string[] } => {
    if (memo.has(id)) return memo.get(id)!;
    if (visiting.has(id)) return { duration: 0, path: [] };
    visiting.add(id);
    const t = scheduledMap.get(id)!;
    const ownDur = Math.max(1, diffDaysDateOnly(t.startDate!, t.dueDate!) + 1);
    let bestPrev = { duration: 0, path: [] as string[] };
    for (const depId of t.dependencyIds) {
      if (scheduledMap.has(depId)) {
        const res = dfs(depId, visiting);
        if (res.duration > bestPrev.duration) bestPrev = res;
      }
    }
    visiting.delete(id);
    const out = { duration: bestPrev.duration + ownDur, path: [...bestPrev.path, id] };
    memo.set(id, out);
    return out;
  };

  let best = { duration: 0, path: [] as string[] };
  for (const t of scheduled) {
    const res = dfs(t.id, new Set());
    if (res.path.length >= 2 && res.duration > best.duration) {
      best = res;
    }
  }

  if (best.path.length < 2) {
    return {
      available: false,
      reason: 'ต้องมีงานที่เชื่อมโยง Dependency และมีกำหนดวันแล้วอย่างน้อย 2 ขั้นตอนจึงจะแสดงเส้นวิกฤติจริงได้',
      taskIds: [],
      totalDurationDays: 0,
    };
  }

  return {
    available: true,
    reason: `คำนวณจากห่วงโซ่ Dependency ที่มีวันเริ่ม–สิ้นสุดจริง (${best.path.length} ขั้นตอน)`,
    taskIds: best.path,
    totalDurationDays: best.duration,
  };
}
