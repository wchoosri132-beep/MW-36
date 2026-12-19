import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  Landmark,
  Lock,
  NotebookPen,
  Pencil,
  Save,
  ShieldAlert,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { OFFICIAL_LOGO_TRANSPARENT } from '../../data/officialAssets';
import {
  diffDaysDateOnly,
  formatCalendarEventSchedule,
  formatTHB,
  formatThaiDate,
  formatThaiDateTime,
  getStatusConfig,
} from '../../services/progressEngine';

interface ReminderMemoItem {
  id: string;
  text: string;
  done: boolean;
  updatedAt: string;
}

const LEGACY_MEMO_KEY = 'mw36_quick_reminder_memo_v1';
const REMINDER_LIST_STORAGE_KEY = 'mw36_director_reminder_list_v1';

function loadInitialReminders(): ReminderMemoItem[] {
  try {
    const raw = localStorage.getItem(REMINDER_LIST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
    const legacy = localStorage.getItem(LEGACY_MEMO_KEY);
    if (legacy && legacy.trim()) {
      const now = new Date().toISOString();
      return legacy
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line, idx) => ({
          id: `memo-migrated-${Date.now()}-${idx}`,
          text: line,
          done: false,
          updatedAt: now,
        }));
    }
  } catch {
    // Ignore storage read errors
  }
  return [];
}

export const ExecutiveOverview: React.FC = () => {
  const {
    state,
    metrics,
    setActiveNav,
    setWorkspaceWorkstreamFilter,
    openTaskDrawer,
    recordProgressSnapshot,
    notify,
  } = useHub();

  const isDirector = state.activeRole === 'director';

  const [reminders, setReminders] = useState<ReminderMemoItem[]>(loadInitialReminders);
  const [newReminderText, setNewReminderText] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(REMINDER_LIST_STORAGE_KEY, JSON.stringify(reminders));
    } catch {
      // Ignore storage quota errors
    }
  }, [reminders]);

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isDirector) {
      notify('สิทธิ์การบันทึกเตือนกันลืมสงวนไว้เฉพาะผู้อำนวยการเท่านั้น', 'warning');
      return;
    }
    const trimmed = newReminderText.trim();
    if (!trimmed) return;

    const nextItem: ReminderMemoItem = {
      id: `memo-${Date.now()}`,
      text: trimmed,
      done: false,
      updatedAt: new Date().toISOString(),
    };
    setReminders((prev) => [nextItem, ...prev]);
    setNewReminderText('');
    notify('บันทึกรายการเตือนกันลืมเรียบร้อยแล้ว', 'success');
  };

  const handleStartEdit = (item: ReminderMemoItem) => {
    if (!isDirector) return;
    setEditingId(item.id);
    setEditingText(item.text);
  };

  const handleSaveEdit = (id: string) => {
    if (!isDirector) return;
    const trimmed = editingText.trim();
    if (!trimmed) return;
    setReminders((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, text: trimmed, updatedAt: new Date().toISOString() } : item
      )
    );
    setEditingId(null);
    setEditingText('');
    notify('แก้ไขรายการเตือนกันลืมเรียบร้อยแล้ว', 'success');
  };

  const handleToggleDone = (id: string) => {
    if (!isDirector) return;
    setReminders((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleDeleteReminder = (id: string) => {
    if (!isDirector) return;
    setReminders((prev) => prev.filter((item) => item.id !== id));
    if (editingId === id) {
      setEditingId(null);
      setEditingText('');
    }
    notify('ลบรายการเตือนกันลืมแล้ว', 'info');
  };

  const activeTasks = useMemo(
    () =>
      state.tasks.filter(
        (t) => !t.archivedAt && getStatusConfig(state, t.statusId).semanticState !== 'cancelled'
      ),
    [state]
  );

  const directorPriorityTasks = useMemo(
    () =>
      activeTasks
        .filter((t) => t.needsDirectorDecision && getStatusConfig(state, t.statusId).semanticState !== 'done')
        .slice(0, 5),
    [activeTasks, state]
  );

  const upcomingEvents = useMemo(
    () =>
      [...state.events]
        .filter((ev) => diffDaysDateOnly(metrics.todayISO, ev.start.slice(0, 10)) >= 0)
        .sort((a, b) => a.start.localeCompare(b.start))
        .slice(0, 5),
    [state.events, metrics.todayISO]
  );

  const handleDrillWorkstream = (wsId: string) => {
    setWorkspaceWorkstreamFilter(wsId);
    setActiveNav('workspace');
  };

  return (
    <div className="space-y-8">
      {/* 1. Official Warm Lanna Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAD4A2] bg-[#FFF4D6] shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Content */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6 bg-gradient-to-br from-[#FFF9E6] via-[#FFF4D2] to-[#FCEAB8]/85">
            <div className="flex items-start gap-4 sm:gap-5">
              <img
                src={OFFICIAL_LOGO_TRANSPARENT}
                alt="ครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง เคียงอยู่ คู่คนแม่วาง"
                className="h-20 w-20 sm:h-24 sm:w-24 object-contain shrink-0 drop-shadow-xs"
              />
              <div className="space-y-1.5 min-w-0">
                <div className="text-xs sm:text-sm font-semibold text-[#9A5B13]">
                  โรงพยาบาลแม่วาง · จังหวัดเชียงใหม่
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#4E2A0E] leading-tight text-balance">
                  ครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง
                </h1>
                <p className="font-display text-sm sm:text-base font-medium text-[#8C5214]">
                  “เคียงอยู่ คู่คนแม่วาง · ร่วมบุญ เพื่อโรงพยาบาลของเรา”
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <p className="text-sm text-[#5E3A1C] leading-relaxed max-w-xl">
                สมทบทุนเสริมโครงสร้างอาคารฉุกเฉิน พระครูบาบุญหลวง และจัดงานทอดผ้าป่ามหากุศล
                เพื่อเป็นที่พึ่งด้านการรักษาพยาบาลของพี่น้องชาวแม่วางอย่างยั่งยืน
              </p>

              {/* Countdown + Quick Actions */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-2xl border border-[#E5C57B] bg-white/90 px-5 py-3 flex items-center gap-4">
                  <div>
                    <div className="text-[11px] font-medium text-[#7C5D3E]">วันงานผ้าป่ามหากุศล</div>
                    <div className="font-display text-sm font-bold text-[#4E2A0E]">
                      7 มีนาคม 2570
                    </div>
                  </div>
                  <div className="h-8 w-px bg-[#EFE2C4]" />
                  <div className="text-right">
                    <div className="text-[11px] font-medium text-[#7C5D3E]">นับถอยหลัง</div>
                    <div className="font-display text-2xl font-bold text-[#9A5B13] tabular-nums leading-none">
                      {metrics.countdownDays >= 0
                        ? `${metrics.countdownDays} วัน`
                        : `ผ่านมา ${Math.abs(metrics.countdownDays)} วัน`}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setActiveNav('director')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#8C5214] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#6E3E0D] transition-colors shadow-xs"
                >
                  <ShieldAlert className="h-4 w-4 text-[#FDE68A]" />
                  ดูเรื่องรอ ผอ. ({metrics.directorDecisionCount})
                </button>
              </div>
            </div>
          </div>

          {/* Right Quick Reminder Memo List (Director-Only Write/Edit) */}
          <div className="lg:col-span-5 flex flex-col border-t lg:border-t-0 lg:border-l border-[#EAD4A2] bg-[#FFFDF7] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2 pb-3">
              <div className="font-display text-sm font-bold text-[#4E2A0E] flex items-center gap-2">
                <NotebookPen className="h-4 w-4 text-[#B87414]" />
                บันทึกเตือนกันลืม
                {reminders.length > 0 && (
                  <span className="text-xs font-medium text-[#9A7B56] tabular-nums">
                    ({reminders.length})
                  </span>
                )}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A7B56]">
                <Lock className="h-3 w-3 text-[#B87414]" />
                {isDirector ? 'สิทธิ์ผู้อำนวยการ' : 'เฉพาะ ผอ. บันทึกได้'}
              </span>
            </div>

            {/* Director Input + Save Button */}
            {isDirector && (
              <form onSubmit={handleAddReminder} className="flex items-center gap-2 pb-3">
                <input
                  type="text"
                  value={newReminderText}
                  onChange={(e) => setNewReminderText(e.target.value)}
                  placeholder="พิมพ์เรื่องที่ต้องการเตือนกันลืม..."
                  className="flex-1 min-w-0 rounded-xl border border-[#E5D3AD] bg-[#FFFBF0] px-3.5 py-2 text-xs sm:text-sm text-[#3B2313] placeholder:text-[#A89070] focus:border-[#D49B27] focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newReminderText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#8C5214] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                >
                  <Save className="h-3.5 w-3.5 text-[#FDE68A]" />
                  บันทึก
                </button>
              </form>
            )}

            {/* Reminder Items List */}
            <div className="flex-1 overflow-y-auto max-h-[210px] rounded-2xl border border-[#EFE2C4] bg-[#FFFBF0] divide-y divide-[#F4E9CE]">
              {reminders.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-[#9A7B56]">
                  {isDirector
                    ? 'ยังไม่มีรายการบันทึก พิมพ์ข้อความด้านบนแล้วกดปุ่ม “บันทึก”'
                    : 'ยังไม่มีรายการบันทึกจากผู้อำนวยการ'}
                </div>
              ) : (
                reminders.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <div key={item.id} className="px-3.5 py-2.5">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            autoFocus
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSaveEdit(item.id);
                              } else if (e.key === 'Escape') {
                                setEditingId(null);
                              }
                            }}
                            className="flex-1 min-w-0 rounded-lg border border-[#D49B27] bg-white px-2.5 py-1.5 text-xs text-[#3B2313] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveEdit(item.id)}
                            disabled={!editingText.trim()}
                            className="rounded-lg bg-[#8C5214] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#6E3E0D] disabled:opacity-40 whitespace-nowrap"
                          >
                            บันทึก
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            aria-label="ยกเลิกการแก้ไข"
                            className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#F3E2BA]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2.5 min-w-0 flex-1">
                            {isDirector ? (
                              <button
                                type="button"
                                onClick={() => handleToggleDone(item.id)}
                                aria-label={item.done ? 'ยกเลิกทำเครื่องหมายเสร็จ' : 'ทำเครื่องหมายเสร็จแล้ว'}
                                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                  item.done
                                    ? 'border-[#15803D] bg-[#15803D] text-white'
                                    : 'border-[#C88A1E] bg-white hover:bg-[#FFF6DD]'
                                }`}
                              >
                                {item.done && <Check className="h-2.5 w-2.5" />}
                              </button>
                            ) : (
                              <span
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                                  item.done ? 'bg-[#15803D]' : 'bg-[#C88A1E]'
                                }`}
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <div
                                className={`text-xs sm:text-[13px] leading-snug break-words ${
                                  item.done
                                    ? 'line-through text-[#9A7B56]'
                                    : 'font-medium text-[#3B2313]'
                                }`}
                              >
                                {item.text}
                              </div>
                              <div className="mt-0.5 text-[10px] text-[#9A7B56] tabular-nums">
                                {formatThaiDateTime(item.updatedAt)}
                              </div>
                            </div>
                          </div>

                          {isDirector && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(item)}
                                title="แก้ไขรายการ"
                                className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#F3E2BA] hover:text-[#4E2A0E] transition-colors"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteReminder(item.id)}
                                title="ลบรายการ"
                                className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 2. 4 Clean, Easy-to-Read Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          onClick={() => {
            setWorkspaceWorkstreamFilter(null);
            setActiveNav('workspace');
          }}
          className="group rounded-2xl border border-[#EFE2C4] bg-white p-5 text-left hover:border-[#D49B27] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#7C5D3E]">ความคืบหน้ารวม</span>
            <TrendingUp className="h-5 w-5 text-[#C88A1E]" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-[#4E2A0E] tabular-nums">
            {metrics.overallProgress !== null ? `${metrics.overallProgress}%` : 'ยังไม่รายงาน'}
          </div>
          <div className="mt-1.5 text-xs text-[#7C5D3E] tabular-nums">
            รายงานแล้ว {metrics.reportedTasksCount} จาก {metrics.totalActiveTasks} งาน
          </div>
        </button>

        <button
          onClick={() => {
            setWorkspaceWorkstreamFilter(null);
            setActiveNav('workspace');
          }}
          className="group rounded-2xl border border-[#EFE2C4] bg-white p-5 text-left hover:border-[#D49B27] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#7C5D3E]">งานเสร็จแล้ว</span>
            <ClipboardList className="h-5 w-5 text-[#15803D]" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-[#4E2A0E] tabular-nums">
            {metrics.doneCount}{' '}
            <span className="text-base font-normal text-[#7C5D3E]">/ {metrics.totalActiveTasks} งาน</span>
          </div>
          <div className="mt-1.5 text-xs text-[#7C5D3E] tabular-nums">
            กำลังทำ {metrics.inProgressCount} · รอตรวจสอบ {metrics.unverifiedCount}
          </div>
        </button>

        <button
          onClick={() => setActiveNav('director')}
          className="group rounded-2xl border border-[#E5C57B] bg-[#FFF9E8] p-5 text-left hover:border-[#B87414] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#8C5214]">รอ ผอ. พิจารณา</span>
            <ShieldAlert className="h-5 w-5 text-[#B45309]" />
          </div>
          <div className="mt-3 font-display text-3xl font-bold text-[#9A5B13] tabular-nums">
            {metrics.directorDecisionCount} <span className="text-base font-normal">เรื่อง</span>
          </div>
          <div className="mt-1.5 text-xs text-[#7C5D3E] group-hover:text-[#4E2A0E]">
            คลิกเพื่อดูและกดอนุมัติ →
          </div>
        </button>

        <button
          onClick={() => setActiveNav('finance')}
          className="group rounded-2xl border border-[#EFE2C4] bg-white p-5 text-left hover:border-[#D49B27] transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-[#7C5D3E]">ยอดบริจาคจริง</span>
            <Landmark className="h-5 w-5 text-[#15803D]" />
          </div>
          <div className="mt-3 font-display text-2xl font-bold text-[#15803D] tabular-nums leading-9">
            {formatTHB(metrics.verifiedIncomeTHB)}
          </div>
          <div className="mt-1.5 text-xs text-[#7C5D3E]">
            แสดงเฉพาะยอดที่ยืนยันแล้ว
          </div>
        </button>
      </section>

      {/* 3. 8 Workstreams Visual Grid (Clean & Friendly) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#4E2A0E]">
              งานทั้ง 8 ฝ่าย
            </h2>
            <p className="text-xs text-[#7C5D3E]">
              แตะที่แต่ละฝ่ายเพื่อดูรายละเอียดและอัปเดตงาน
            </p>
          </div>
          <button
            onClick={() => {
              setWorkspaceWorkstreamFilter(null);
              setActiveNav('workspace');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8C5214] hover:text-[#6E3E0D]"
          >
            ดูงานทั้งหมด
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.workstreamMetrics.map((wm) => {
            const hasIssues = wm.overdueCount > 0 || wm.blockedCount > 0;
            return (
              <button
                key={wm.workstream.id}
                onClick={() => handleDrillWorkstream(wm.workstream.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[#EFE2C4] bg-white p-5 text-left hover:border-[#D49B27] hover:bg-[#FFFDF7] transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold tracking-wide text-[#9A5B13]">
                      {wm.workstream.code}
                    </span>
                    {wm.directorDecisionCount > 0 ? (
                      <span className="text-xs font-semibold text-[#B45309]">
                        รอ ผอ. {wm.directorDecisionCount}
                      </span>
                    ) : hasIssues ? (
                      <span className="text-xs font-semibold text-[#DC2626]">ต้องดูแล</span>
                    ) : (
                      <span className="text-xs text-[#7C5D3E] tabular-nums">
                        {wm.totalActiveTasks} งาน
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2 font-display text-base font-bold text-[#4E2A0E] group-hover:text-[#8C5214] leading-snug">
                    {wm.workstream.name}
                  </h3>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-xl font-bold text-[#3B2313] tabular-nums">
                      {wm.progress !== null ? `${wm.progress}%` : 'ยังไม่รายงาน'}
                    </span>
                    <span className="text-xs text-[#7C5D3E] tabular-nums">
                      เสร็จ {wm.doneCount}/{wm.totalActiveTasks}
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F7EED8]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${wm.progress ?? 0}%`,
                        backgroundColor: wm.progress !== null ? '#D49B27' : '#E5D3AD',
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 4. Action & Schedule (2 Clean Columns) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Director Priority List */}
        <div className="lg:col-span-7 rounded-2xl border border-[#EFE2C4] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#F4E9CE] bg-[#FFF9EB] px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#4E2A0E]">
              เรื่องเร่งด่วนรอ ผอ. พิจารณา
            </h2>
            <button
              onClick={() => setActiveNav('director')}
              className="text-xs font-semibold text-[#8C5214] hover:underline"
            >
              ดูทั้งหมด →
            </button>
          </div>
          <div className="divide-y divide-[#F4E9CE]">
            {directorPriorityTasks.length > 0 ? (
              directorPriorityTasks.map((t) => {
                const ws = state.workstreams.find((w) => w.id === t.workstreamId);
                return (
                  <button
                    key={t.id}
                    onClick={() => openTaskDrawer(t.id)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-3.5 text-left hover:bg-[#FFFBF0] transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#3B2313] leading-snug">
                        {t.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#7C5D3E]">
                        {ws?.name ?? t.workstreamId} · {t.suggestedRole || 'คณะทำงาน'}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#FFF3D1] px-3 py-1.5 text-xs font-semibold text-[#8C5214] whitespace-nowrap">
                      เปิดดู
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="px-5 py-8 text-center text-sm text-[#7C5D3E] flex flex-col items-center gap-2">
                <CheckCircle2 className="h-6 w-6 text-[#15803D]" />
                <span>ไม่มีเรื่องค้างรอ ผอ. ตัดสินใจในขณะนี้</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Upcoming Calendar Dates */}
        <div className="lg:col-span-5 rounded-2xl border border-[#EFE2C4] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#F4E9CE] bg-[#FFF9EB] px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#4E2A0E] flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#B87414]" />
              กำหนดการสำคัญ
            </h2>
            <button
              onClick={() => setActiveNav('timeline')}
              className="text-xs font-semibold text-[#8C5214] hover:underline"
            >
              ดูปฏิทิน →
            </button>
          </div>
          <div className="divide-y divide-[#F4E9CE]">
            {upcomingEvents.map((ev) => {
              const sched = formatCalendarEventSchedule(ev);
              return (
                <div key={ev.id} className="px-5 py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#A66A15] tabular-nums">
                      {sched.dateLabel}
                    </div>
                    <div className="mt-0.5 text-sm font-medium text-[#3B2313] leading-snug">
                      {ev.title}
                    </div>
                  </div>
                  <span className="shrink-0 text-xs text-[#7C5D3E] tabular-nums">
                    {sched.timeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. Lightweight Weekly Progress Snapshot Bar */}
      <section className="rounded-2xl border border-[#EFE2C4] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 no-print">
        <div>
          <h3 className="font-display text-sm font-bold text-[#4E2A0E]">
            บันทึกประวัติความคืบหน้าจริง ({state.snapshots.length} ครั้ง)
          </h3>
          <p className="text-xs text-[#7C5D3E] mt-0.5">
            {state.snapshots.length > 0
              ? `บันทึกล่าสุด: ${formatThaiDateTime(state.snapshots[state.snapshots.length - 1].asOf)} · ณ ${formatThaiDate(metrics.todayISO)}`
              : 'กดบันทึกทุกสัปดาห์เมื่อมีการอัปเดตงาน เพื่อเก็บประวัติความก้าวหน้าจริง'}
          </p>
        </div>
        <button
          onClick={() => recordProgressSnapshot('บันทึกความคืบหน้าประจำสัปดาห์')}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D49B27] bg-[#FFF8E6] px-4 py-2 text-xs font-semibold text-[#8C5214] hover:bg-[#FDE9B2] transition-colors whitespace-nowrap shrink-0"
        >
          <Camera className="h-4 w-4" />
          บันทึกความคืบหน้าตอนนี้
        </button>
      </section>
    </div>
  );
};
