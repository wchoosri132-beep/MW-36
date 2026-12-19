import React, { useMemo, useState } from 'react';
import { Calendar, ExternalLink, Flag, GitBranch, Layers, Plus } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  computeRealCriticalPath,
  diffDaysDateOnly,
  formatCalendarEventSchedule,
  formatThaiDate,
  getStatusConfig,
  getTaskEffectiveProgress,
} from '../../services/progressEngine';

const TIMELINE_START = '2026-10-15';
const TIMELINE_END = '2027-05-15';

const MONTHS_AXIS = [
  { label: 'ต.ค. 69', start: '2026-10-15', end: '2026-11-01' },
  { label: 'พ.ย. 69', start: '2026-11-01', end: '2026-12-01' },
  { label: 'ธ.ค. 69', start: '2026-12-01', end: '2027-01-01' },
  { label: 'ม.ค. 70', start: '2027-01-01', end: '2027-02-01' },
  { label: 'ก.พ. 70', start: '2027-02-01', end: '2027-03-01' },
  { label: 'มี.ค. 70', start: '2027-03-01', end: '2027-04-01' },
  { label: 'เม.ย. 70', start: '2027-04-01', end: '2027-05-01' },
  { label: 'พ.ค. 70', start: '2027-05-01', end: '2027-05-15' },
];

export const MasterTimeline: React.FC = () => {
  const {
    state,
    metrics,
    permissions,
    openTaskDrawer,
    updateCalendarEvent,
    addManualCalendarEvent,
  } = useHub();

  const [tab, setTab] = useState<'gantt' | 'calendar' | 'milestones'>('calendar');
  const [zoom, setZoom] = useState<'compact' | 'wide'>('compact');
  const [showSubtasks, setShowSubtasks] = useState(false);
  const [showNewEventForm, setShowNewEventForm] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evStart, setEvStart] = useState('');
  const [evEnd, setEvEnd] = useState('');
  const [evLocation, setEvLocation] = useState('โรงพยาบาลแม่วาง');
  const [evWs, setEvWs] = useState('WS01');

  const totalSpanDays = diffDaysDateOnly(TIMELINE_START, TIMELINE_END);

  const pctForDate = (iso: string): number => {
    const d = diffDaysDateOnly(TIMELINE_START, iso);
    return Math.max(0, Math.min(100, (d / totalSpanDays) * 100));
  };

  const activeTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) =>
          !t.archivedAt &&
          getStatusConfig(state, t.statusId).semanticState !== 'cancelled' &&
          (showSubtasks || !t.parentTaskId)
      ),
    [showSubtasks, state]
  );

  const scheduledTasks = useMemo(
    () => activeTasks.filter((t) => t.startDate || t.dueDate),
    [activeTasks]
  );

  const unscheduledTasks = useMemo(
    () => activeTasks.filter((t) => !t.startDate && !t.dueDate),
    [activeTasks]
  );

  const criticalPath = useMemo(() => computeRealCriticalPath(activeTasks), [activeTasks]);

  const todayPct = pctForDate(metrics.todayISO);
  const mainEventPct = pctForDate(state.project.eventDate);

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!evTitle.trim() || !evStart) return;
    addManualCalendarEvent({
      title: evTitle.trim(),
      start: evStart,
      end: evEnd || evStart,
      allDay: true,
      location: evLocation,
      suggestedWorkstreamCodes: [evWs],
    });
    setEvTitle('');
    setEvStart('');
    setEvEnd('');
    setShowNewEventForm(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#4E2A0E]">ปฏิทินและกำหนดการโครงการ</h1>
          <p className="mt-1 text-sm text-[#7C5D3E]">
            ติดตามวันนัดสำคัญ หมุดหมายโครงการ และแผนงานตามช่วงเวลา
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#EFE2C4] bg-white p-1 text-xs">
          <button
            onClick={() => setTab('gantt')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'gantt' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Gantt Timeline
          </button>
          <button
            onClick={() => setTab('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'calendar' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            ปฏิทินโครงการ ({state.events.length})
          </button>
          <button
            onClick={() => setTab('milestones')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'milestones' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            Milestones ({state.milestones.length})
          </button>
        </div>
      </div>

      {/* TAB 1: GANTT TIMELINE */}
      {tab === 'gantt' && (
        <div className="space-y-5">
          {/* Controls & Honest Critical Path Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-xl border border-[#EFE2C4] bg-white px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 cursor-pointer text-[#4E2A0E]">
                <input
                  type="checkbox"
                  checked={showSubtasks}
                  onChange={(e) => setShowSubtasks(e.target.checked)}
                  className="rounded accent-[#8C5214]"
                />
                แสดงงานย่อย (ซ่อนเป็นค่าเริ่มต้น)
              </label>

              <div className="flex items-center gap-1 rounded-md bg-[#FDF2D4] p-0.5">
                <button
                  onClick={() => setZoom('compact')}
                  className={`rounded px-2.5 py-1 ${zoom === 'compact' ? 'bg-white text-[#8C5214] font-medium' : 'text-[#7C5D3E]'}`}
                >
                  มุมมองเดือน
                </button>
                <button
                  onClick={() => setZoom('wide')}
                  className={`rounded px-2.5 py-1 ${zoom === 'wide' ? 'bg-white text-[#8C5214] font-medium' : 'text-[#7C5D3E]'}`}
                >
                  ขยายละเอียด (สัปดาห์)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[#7C5D3E]">
              <GitBranch className="h-3.5 w-3.5 text-[#B87414] shrink-0" />
              <span>
                <strong className="text-[#4E2A0E]">Critical Path:</strong>{' '}
                {criticalPath.available
                  ? `${criticalPath.taskIds.join(' → ')} (รวม ${criticalPath.totalDurationDays} วัน)`
                  : criticalPath.reason}
              </span>
            </div>
          </div>

          {/* Interactive Gantt Grid */}
          <div className="overflow-x-auto rounded-xl border border-[#EFE2C4] bg-white">
            <div className={zoom === 'wide' ? 'min-w-[1400px]' : 'min-w-[960px]'}>
              {/* Axis Header */}
              <div className="flex border-b border-[#EFE2C4] bg-[#FFF9EB] text-xs font-medium text-[#7C5D3E]">
                <div className="w-72 shrink-0 border-r border-[#EFE2C4] px-4 py-3">
                  กลุ่มงาน / รายการที่มีกำหนดวัน
                </div>
                <div className="relative flex-1 flex">
                  {MONTHS_AXIS.map((m) => {
                    const widthPct =
                      (diffDaysDateOnly(m.start, m.end) / totalSpanDays) * 100;
                    return (
                      <div
                        key={m.label}
                        style={{ width: `${widthPct}%` }}
                        className="border-r border-[#EFE2C4]/70 px-2 py-3 text-center tabular-nums"
                      >
                        {m.label}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Project Milestones & Calendar Seed Track */}
              <div className="flex border-b border-[#EFE2C4] bg-[#FFF9EB]/50 text-xs">
                <div className="w-72 shrink-0 border-r border-[#EFE2C4] px-4 py-3 font-semibold text-[#6E3E0D]">
                  กำหนดการ Calendar Seed & วันงานหลัก
                </div>
                <div className="relative flex-1 h-12">
                  {/* Today Marker */}
                  <div
                    style={{ left: `${todayPct}%` }}
                    className="absolute top-0 bottom-0 w-px bg-[#0369A1]"
                    title={`วันนี้ (${formatThaiDate(metrics.todayISO)})`}
                  />
                  {/* Main Event Marker 7 Mar 2027 */}
                  <div
                    style={{ left: `${mainEventPct}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#B87414]"
                    title="วันงานหลัก 7 มี.ค. 2570"
                  />
                  {state.events.map((ev) => {
                    const sched = formatCalendarEventSchedule(ev);
                    const leftPct = pctForDate(ev.start.slice(0, 10));
                    const rightPct = pctForDate(sched.inclusiveEndDate);
                    const widthPct = Math.max(1.4, rightPct - leftPct + 0.8);
                    return (
                      <div
                        key={ev.id}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        title={`${ev.title} (${sched.dateLabel} · ${sched.timeLabel}) — กำหนดการเท่านั้น`}
                        className="absolute top-2.5 h-7 rounded-md bg-[#B87414]/20 border border-[#B87414] px-1.5 flex items-center overflow-hidden"
                      >
                        <span className="truncate text-[10px] font-medium text-[#6E3E0D]">
                          {ev.title}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Workstream Rows */}
              {state.workstreams
                .filter((w) => !w.archivedAt && w.active)
                .sort((a, b) => a.order - b.order)
                .map((ws) => {
                  const wsTasks = scheduledTasks
                    .filter((t) => t.workstreamId === ws.id)
                    .sort((a, b) => (a.startDate ?? a.dueDate ?? '').localeCompare(b.startDate ?? b.dueDate ?? ''));

                  return (
                    <div key={ws.id} className="border-b border-[#EFE2C4] last:border-b-0">
                      <div className="flex bg-[#FFF9EB]/70 text-xs font-semibold">
                        <div className="w-72 shrink-0 border-r border-[#EFE2C4] px-4 py-2 flex items-center justify-between">
                          <span style={{ color: ws.color }}>
                            {ws.code} {ws.name}
                          </span>
                          <span className="text-[11px] font-normal text-[#7C5D3E] tabular-nums">
                            {wsTasks.length} งานมีกำหนดวัน
                          </span>
                        </div>
                        <div className="relative flex-1">
                          <div style={{ left: `${todayPct}%` }} className="absolute top-0 bottom-0 w-px bg-[#0369A1]/40" />
                          <div style={{ left: `${mainEventPct}%` }} className="absolute top-0 bottom-0 w-px bg-[#B87414]/50" />
                        </div>
                      </div>

                      {wsTasks.map((t) => {
                        const startIso = t.startDate ?? t.dueDate!;
                        const endIso = t.dueDate ?? t.startDate!;
                        const leftPct = pctForDate(startIso);
                        const rightPct = pctForDate(endIso);
                        const widthPct = Math.max(1.8, rightPct - leftPct + 1);
                        const st = getStatusConfig(state, t.statusId);
                        const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
                        const isCrit = criticalPath.taskIds.includes(t.id);

                        return (
                          <div
                            key={t.id}
                            onClick={() => openTaskDrawer(t.id)}
                            className="flex cursor-pointer border-t border-[#FDF2D4] hover:bg-[#FFF9EB] text-xs"
                          >
                            <div className="w-72 shrink-0 border-r border-[#EFE2C4] px-4 py-2.5 truncate">
                              <span className="font-mono text-[10px] text-[#7C5D3E] mr-1.5">{t.id}</span>
                              <span className="text-[#4E2A0E]">{t.title}</span>
                            </div>
                            <div className="relative flex-1 h-10">
                              <div style={{ left: `${todayPct}%` }} className="absolute top-0 bottom-0 w-px bg-[#0369A1]/30" />
                              <div style={{ left: `${mainEventPct}%` }} className="absolute top-0 bottom-0 w-px bg-[#B87414]/40" />
                              <div
                                style={{
                                  left: `${leftPct}%`,
                                  width: `${widthPct}%`,
                                  backgroundColor: isCrit ? '#B91C1C' : st.color,
                                }}
                                title={`${t.title} (${formatThaiDate(startIso)} – ${formatThaiDate(endIso)}) · ${st.label}`}
                                className="absolute top-2 h-6 rounded-md px-2 flex items-center justify-between text-[10px] font-medium text-white shadow-xs overflow-hidden"
                              >
                                <span className="truncate">{st.label}</span>
                                {eff !== null && <span className="ml-1 tabular-nums">{eff}%</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
            </div>
          </div>

          {/* Unscheduled Tasks Group (Strict Anti-Fabrication Rule) */}
          <div className="rounded-xl border border-[#EFE2C4] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 rounded-t-xl">
              <div>
                <h2 className="text-sm font-semibold text-[#4E2A0E]">
                  งานที่ยังไม่กำหนดวัน (Unscheduled) — {unscheduledTasks.length} รายการ
                </h2>
                <p className="text-xs text-[#7C5D3E]">
                  ระบบจะไม่สร้างวันเริ่ม/กำหนดส่งสมมติบน Gantt · คลิกที่รายการเพื่อกำหนด Start Date / Due Date จริง
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 divide-y md:divide-y-0 md:gap-px bg-[#EFE2C4]">
              {unscheduledTasks.map((t) => {
                const st = getStatusConfig(state, t.statusId);
                return (
                  <button
                    key={t.id}
                    onClick={() => openTaskDrawer(t.id)}
                    className="bg-white p-3.5 text-left hover:bg-[#FFF9EB] transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#7C5D3E]">
                      <span>{t.id}</span>
                      <span className="font-sans" style={{ color: st.color }}>
                        {st.label}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-[#4E2A0E] line-clamp-2">{t.title}</div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GOOGLE CALENDAR SEED & PROJECT SCHEDULE */}
      {tab === 'calendar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 text-xs text-[#7C5D3E]">
            <div>
              <strong className="text-[#4E2A0E]">นโยบาย Calendar Source of Truth:</strong> กำหนดการจาก Google Calendar
              ยืนยันเฉพาะการลงนัดหมาย ไม่ถือว่างานเสร็จสิ้นเมื่อวันผ่านไป และไม่เขียนกลับไปแก้ไข Google Calendar ต้นฉบับ
            </div>
            {permissions.canEditTasks && (
              <button
                onClick={() => setShowNewEventForm(!showNewEventForm)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มกำหนดการใน Hub
              </button>
            )}
          </div>

          {showNewEventForm && (
            <form onSubmit={handleAddEvent} className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#4E2A0E]">เพิ่มกำหนดการใหม่เฉพาะใน MW 36 Project Hub</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <input
                  required
                  type="text"
                  placeholder="ชื่อกำหนดการ/นัดหมาย *"
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  className="sm:col-span-2 rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <input
                  required
                  type="date"
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 tabular-nums focus:border-[#8C5214] focus:outline-none"
                />
                <input
                  type="date"
                  value={evEnd}
                  onChange={(e) => setEvEnd(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 tabular-nums focus:border-[#8C5214] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="สถานที่"
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <select
                  value={evWs}
                  onChange={(e) => setEvWs(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                >
                  {state.workstreams.filter((w) => !w.archivedAt).map((w) => (
                    <option key={w.id} value={w.code}>
                      {w.code} — {w.name}
                    </option>
                  ))}
                </select>
                <div className="sm:col-span-2 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewEventForm(false)}
                    className="rounded-lg border border-[#EFE2C4] px-3 py-2 text-[#7C5D3E]"
                  >
                    ยกเลิก
                  </button>
                  <button type="submit" className="rounded-lg bg-[#8C5214] px-4 py-2 font-medium text-white">
                    บันทึกกำหนดการ
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4] bg-white">
            {[...state.events]
              .sort((a, b) => a.start.localeCompare(b.start))
              .map((ev) => {
                const sched = formatCalendarEventSchedule(ev);
                const isPast = diffDaysDateOnly(metrics.todayISO, sched.inclusiveEndDate) < 0;
                const linkedTask = ev.linkedTaskId
                  ? state.tasks.find((t) => t.id === ev.linkedTaskId)
                  : null;

                return (
                  <div key={ev.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#B87414] tabular-nums">{sched.dateLabel}</span>
                        <span className="text-[#DFCA9F]">·</span>
                        <span className="text-[#7C5D3E] tabular-nums">{sched.timeLabel}</span>
                        <span className="text-[#DFCA9F]">·</span>
                        <span className="text-[#7C5D3E]">หมวดแนะนำ: {ev.suggestedWorkstreamCodes.join(', ')}</span>
                        {isPast && ev.completionStatus === 'unverified' && (
                          <>
                            <span className="text-[#DFCA9F]">·</span>
                            <span className="text-[#B45309] font-medium">เลยวันนัดแล้ว (ยังไม่ยืนยันผลจัดจริง)</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#4E2A0E]">{ev.title}</h3>
                      <div className="text-xs text-[#7C5D3E] flex flex-wrap gap-x-3 gap-y-1">
                        <span>แหล่งที่มา: {ev.sourceCalendarName}</span>
                        {ev.externalId && <span className="font-mono">External ID: {ev.externalId}</span>}
                        {ev.lifeOsTodoistId && (
                          <span className="font-mono text-[#8C5214]">LifeOS/Todoist ID: {ev.lifeOsTodoistId}</span>
                        )}
                        {ev.notes && <span>หมายเหตุ: {ev.notes}</span>}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                      <select
                        disabled={!permissions.canEditTasks}
                        value={ev.verificationStatus}
                        onChange={(e) =>
                          updateCalendarEvent(ev.id, {
                            verificationStatus: e.target.value as typeof ev.verificationStatus,
                            completionStatus: e.target.value === 'verified_held' ? 'held' : 'unverified',
                          })
                        }
                        className="rounded-lg border border-[#EFE2C4] bg-white px-2.5 py-1.5 text-xs focus:border-[#8C5214] focus:outline-none"
                      >
                        <option value="calendar_schedule_only">กำหนดการเท่านั้น (รอยืนยันผล)</option>
                        <option value="verified_held">ยืนยันจัดกิจกรรม/ประชุมแล้ว</option>
                        <option value="postponed">เลื่อนกำหนดการ</option>
                        <option value="cancelled">ยกเลิกนัด</option>
                      </select>

                      {linkedTask && (
                        <button
                          onClick={() => openTaskDrawer(linkedTask.id)}
                          className="rounded-lg border border-[#8C5214] px-2.5 py-1.5 font-medium text-[#8C5214] hover:bg-[#8C5214]/10"
                        >
                          เปิดงาน {linkedTask.id}
                        </button>
                      )}

                      {ev.sourceUrl && (
                        <a
                          href={ev.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#EFE2C4] px-2.5 py-1.5 text-[#7C5D3E] hover:text-[#4E2A0E]"
                        >
                          Google Cal
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: MILESTONES (Project vs Historical Building Milestones) */}
      {tab === 'milestones' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#EFE2C4] bg-white">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 rounded-t-xl">
              <h2 className="text-sm font-semibold text-[#4E2A0E]">หมุดหมายโครงการ 36 ปี (M06–M09)</h2>
              <p className="text-xs text-[#7C5D3E]">อ้างอิงตามร่างโครงการและกำหนดนัดจริง</p>
            </div>
            <div className="divide-y divide-[#EFE2C4]">
              {state.milestones
                .filter((m) => !m.isHistorical)
                .map((m) => (
                  <div key={m.id} className="px-5 py-4 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#8C5214]">{m.id} · {m.workstreamId}</span>
                      <span className="font-semibold text-[#4E2A0E] tabular-nums">{formatThaiDate(m.targetDate, true)}</span>
                    </div>
                    <div className="text-sm font-medium text-[#4E2A0E]">{m.title}</div>
                    <div className="text-[#7C5D3E]">
                      หลักฐาน: {m.evidenceStatus} · แหล่งอ้างอิง: {m.sourceIds.join(', ')}
                      {m.condition ? ` · เงื่อนไข: ${m.condition}` : ''}
                      {m.note ? ` · ${m.note}` : ''}
                    </div>
                  </div>
                ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#EFE2C4] bg-white">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 rounded-t-xl">
              <h2 className="text-sm font-semibold text-[#4E2A0E]">ประวัติอาคารพระครูบาบุญหลวง (Historical Milestones M01–M05)</h2>
              <p className="text-xs text-[#7C5D3E]">แยกจาก Calendar ส่วนตัว ไม่นำเข้าปฏิทินโดยอัตโนมัติ</p>
            </div>
            <div className="divide-y divide-[#EFE2C4]">
              {state.milestones
                .filter((m) => m.isHistorical)
                .map((m) => (
                  <div key={m.id} className="px-5 py-4 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-[#6E3E0D]">{m.id} · {m.workstreamId}</span>
                      <span className="font-semibold text-[#4E2A0E] tabular-nums">
                        {m.targetDate ? formatThaiDate(m.targetDate, true) : 'ข้อมูลขัดกัน (รอยืนยัน)'}
                      </span>
                    </div>
                    <div className="text-sm font-medium text-[#4E2A0E]">{m.title}</div>
                    <div className="text-[#7C5D3E]">
                      หลักฐาน: {m.evidenceStatus} · แหล่งอ้างอิง: {m.sourceIds.join(', ')}
                    </div>
                    {m.candidateDates && (
                      <div className="text-[#B45309] font-medium">
                        วันที่ที่พบในเอกสาร 2 ฉบับ: {m.candidateDates.map((d) => formatThaiDate(d)).join(' เทียบกับ ')}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
