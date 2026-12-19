import type { HubState } from '../types/mw36';
import {
  computeDashboardMetrics,
  diffDaysDateOnly,
  formatCalendarEventSchedule,
  formatTHB,
  formatThaiDate,
  getStatusConfig,
  getTaskScheduleFlag,
} from './progressEngine';

export interface WeeklyExecutiveReport {
  generatedAt: string;
  asOfThaiDate: string;
  headline: string;
  markdownText: string;
  lineSummaryText: string;
}

/**
 * Generates an honest, strictly evidence-based Weekly Executive Summary Report.
 * Never fabricates progress %, donation totals, or completion statuses.
 */
export function generateWeeklyExecutiveReport(state: HubState): WeeklyExecutiveReport {
  const metrics = computeDashboardMetrics(state);
  const nowIso = new Date().toISOString();
  const asOfThai = formatThaiDate(metrics.todayISO, true);

  const progressText =
    metrics.overallProgress !== null
      ? `${metrics.overallProgress}% (เฉพาะงานที่รายงานแล้ว ${metrics.reportedTasksCount}/${metrics.totalActiveTasks} งาน · ความครอบคลุม ${metrics.overallCoveragePct}%)`
      : `ยังไม่รายงาน (รอรายงานความคืบหน้าจริงจากกลุ่มงาน · ${metrics.reportedTasksCount}/${metrics.totalActiveTasks} งาน)`;

  const activeTasks = state.tasks.filter(
    (t) => !t.archivedAt && getStatusConfig(state, t.statusId).semanticState !== 'cancelled'
  );

  const directorTasks = activeTasks.filter(
    (t) => t.needsDirectorDecision && getStatusConfig(state, t.statusId).semanticState !== 'done'
  );
  const blockedTasks = activeTasks.filter(
    (t) => getStatusConfig(state, t.statusId).semanticState === 'blocked'
  );
  const overdueTasks = activeTasks.filter((t) => {
    const sem = getStatusConfig(state, t.statusId).semanticState;
    return getTaskScheduleFlag(t, sem, metrics.todayISO) === 'overdue';
  });

  const upcomingEvents = state.events
    .filter((ev) => diffDaysDateOnly(metrics.todayISO, ev.start.slice(0, 10)) >= 0)
    .sort((a, b) => a.start.localeCompare(b.start))
    .slice(0, 5);

  const wsLines = metrics.workstreamMetrics.map((wm) => {
    const p = wm.progress !== null ? `${wm.progress}%` : 'ยังไม่รายงาน';
    return `- ${wm.workstream.code} ${wm.workstream.name}: ${p} (รายงานแล้ว ${wm.reportedTasksCount}/${wm.totalActiveTasks} งาน · เสร็จ ${wm.doneCount} · กำลังทำ ${wm.inProgressCount} · ติดปัญหา ${wm.blockedCount} · ล่าช้า ${wm.overdueCount})`;
  });

  const directorLines =
    directorTasks.length > 0
      ? directorTasks.slice(0, 8).map((t) => `- [${t.id}] ${t.title} (${t.workstreamId})`)
      : ['- ไม่มีรายการงานที่ติดธงรอ ผอ. ตัดสินใจเพิ่มเติม'];

  const unresolvedQ = state.reviewQueue.filter((q) => q.state !== 'resolved');

  const eventLines =
    upcomingEvents.length > 0
      ? upcomingEvents.map((ev) => {
          const sched = formatCalendarEventSchedule(ev);
          return `- ${sched.dateLabel} (${sched.timeLabel}): ${ev.title} [สถานะ: กำหนดการจากปฏิทิน]`;
        })
      : ['- ไม่มีกำหนดการที่กำลังจะมาถึงในปฏิทิน'];

  const markdownText = [
    `# รายงานสรุปความก้าวหน้าประจำสัปดาห์ — MW 36 Project Hub`,
    `โครงการ: ${state.project.name} (${state.project.slogan})`,
    `ข้อมูล ณ วันที่: ${asOfThai} | นับถอยหลังสู่วันงานหลัก (${formatThaiDate(state.project.eventDate, true)}): ${metrics.countdownDays >= 0 ? `อีก ${metrics.countdownDays} วัน` : `ผ่านมาแล้ว ${Math.abs(metrics.countdownDays)} วัน`}`,
    ``,
    `## 1. ภาพรวมความก้าวหน้า (จากข้อมูลจริงในระบบเท่านั้น)`,
    `- ความก้าวหน้าภาพรวม: ${progressText}`,
    `- งานทั้งหมดในขอบเขต: ${metrics.totalActiveTasks} งาน`,
    `  - เสร็จสิ้น: ${metrics.doneCount} | กำลังดำเนินการ: ${metrics.inProgressCount} | ยังไม่เริ่ม: ${metrics.todoCount}`,
    `  - ติดปัญหา/รอข้อมูล: ${metrics.blockedCount} | รออนุมัติ: ${metrics.reviewCount} | เกินกำหนด: ${metrics.overdueCount} | รอตรวจสอบ: ${metrics.unverifiedCount}`,
    `- รายการรอตัดสินใจตั้งต้น (Review Queue): คงค้าง ${unresolvedQ.length}/${state.reviewQueue.length} รายการ`,
    ``,
    `## 2. สถานะรายกลุ่มงาน (8 Workstreams)`,
    ...wsLines,
    ``,
    `## 3. รายการเร่งด่วน / รอ ผอ. ตัดสินใจ (${directorTasks.length} งาน)`,
    ...directorLines,
    ...(blockedTasks.length > 0
      ? ['', `### งานติดปัญหา/รอข้อมูล (${blockedTasks.length} งาน)`, ...blockedTasks.map((t) => `- [${t.id}] ${t.title}: ${t.blocker || 'ยังไม่ระบุสาเหตุ'}`)]
      : []),
    ...(overdueTasks.length > 0
      ? ['', `### งานเกินกำหนด (${overdueTasks.length} งาน)`, ...overdueTasks.map((t) => `- [${t.id}] ${t.title} (กำหนดส่ง ${formatThaiDate(t.dueDate)})`)]
      : []),
    ``,
    `## 4. กำหนดการสำคัญที่จะมาถึง`,
    ...eventLines,
    ``,
    `## 5. สถานะการเงินและระดมทุน (ยอดจริงที่ยืนยันแล้วเท่านั้น)`,
    `- ยอดรับบริจาคจริง (ยืนยันแล้ว): ${formatTHB(metrics.verifiedIncomeTHB)}`,
    `- รายจ่ายจริง (ยืนยันแล้ว): ${formatTHB(metrics.verifiedExpenseTHB)}`,
    `- ยอดคงเหลือสุทธิ (ยืนยันแล้ว): ${formatTHB(metrics.verifiedNetTHB)}`,
    `- รายการรอตรวจสอบบัญชี: ${metrics.pendingTransactionsCount} รายการ`,
    `- หมายเหตุ: ไม่รวมตัวเลขร่าง/ประมาณการในเอกสาร (ห้ามเผยแพร่เป้าระดมทุนร่างต่อสาธารณะ)`,
  ].join('\n');

  const lineSummaryText = [
    `【สรุปประจำสัปดาห์ | MW 36 Project Hub】`,
    `ณ วันที่ ${formatThaiDate(metrics.todayISO)} | นับถอยหลังวันงาน 7 มี.ค. 2570: อีก ${metrics.countdownDays} วัน`,
    `• ความก้าวหน้า: ${metrics.overallProgress !== null ? `${metrics.overallProgress}%` : 'ยังไม่รายงาน'} (รายงานแล้ว ${metrics.reportedTasksCount}/${metrics.totalActiveTasks} งาน)`,
    `• เสร็จ ${metrics.doneCount} | กำลังทำ ${metrics.inProgressCount} | ติดปัญหา ${metrics.blockedCount} | ล่าช้า ${metrics.overdueCount}`,
    `• งานรอ ผอ. ตัดสินใจ: ${directorTasks.length} งาน | คิวรอทบทวน: ${unresolvedQ.length} รายการ`,
    `• ยอดรับบริจาคจริง (ยืนยันแล้ว): ${formatTHB(metrics.verifiedIncomeTHB)}`,
    `กรุณาอัปเดตความคืบหน้ากลุ่มงานของท่านใน MW 36 Project Hub`,
  ].join('\n');

  return {
    generatedAt: nowIso,
    asOfThaiDate: asOfThai,
    headline: `รายงานสรุปประจำสัปดาห์ โครงการ 36 ปี รพ.แม่วาง (${asOfThai})`,
    markdownText,
    lineSummaryText,
  };
}
