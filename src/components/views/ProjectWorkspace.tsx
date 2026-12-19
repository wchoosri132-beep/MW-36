import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Filter,
  Kanban,
  Layers,
  List,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  formatThaiDate,
  getStatusConfig,
  getTaskEffectiveProgress,
  getTaskScheduleFlag,
} from '../../services/progressEngine';

type ViewMode = 'grouped' | 'list' | 'kanban';
type SortField = 'id' | 'title' | 'dueDate' | 'progress' | 'updatedAt';

export const ProjectWorkspace: React.FC = () => {
  const {
    state,
    metrics,
    permissions,
    workspaceWorkstreamFilter,
    setWorkspaceWorkstreamFilter,
    openTaskDrawer,
    createTask,
    updateTask,
  } = useHub();

  // Default to clean grouped-by-workstream view & keep advanced filters tucked away
  const [viewMode, setViewMode] = useState<ViewMode>('grouped');
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedWorkstreams, setSelectedWorkstreams] = useState<string[]>(
    workspaceWorkstreamFilter ? [workspaceWorkstreamFilter] : []
  );
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [scheduleFilter, setScheduleFilter] = useState<'all' | 'overdue' | 'due_soon' | 'unscheduled' | 'director'>('all');
  const [sortField, setSortField] = useState<SortField>('id');
  const [sortAsc, setSortAsc] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newWsId, setNewWsId] = useState('WS01');
  const [newStatusId, setNewStatusId] = useState('status-todo');
  const [newPriorityId, setNewPriorityId] = useState('prio-medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [newNextAction, setNewNextAction] = useState('');

  useEffect(() => {
    if (workspaceWorkstreamFilter) {
      setSelectedWorkstreams([workspaceWorkstreamFilter]);
    }
  }, [workspaceWorkstreamFilter]);

  const activeTasks = useMemo(() => state.tasks.filter((t) => !t.archivedAt), [state.tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeTasks
      .filter((t) => {
        if (q) {
          const hit =
            t.id.toLowerCase().includes(q) ||
            t.title.toLowerCase().includes(q) ||
            t.description.toLowerCase().includes(q) ||
            t.nextAction.toLowerCase().includes(q) ||
            t.suggestedRole.toLowerCase().includes(q);
          if (!hit) return false;
        }
        if (selectedWorkstreams.length > 0 && !selectedWorkstreams.includes(t.workstreamId)) {
          return false;
        }
        if (selectedStatuses.length > 0 && !selectedStatuses.includes(t.statusId)) {
          return false;
        }
        if (scheduleFilter !== 'all') {
          const sem = getStatusConfig(state, t.statusId).semanticState;
          const flag = getTaskScheduleFlag(t, sem, metrics.todayISO);
          if (scheduleFilter === 'overdue' && flag !== 'overdue') return false;
          if (scheduleFilter === 'due_soon' && flag !== 'due_soon' && flag !== 'due_today') return false;
          if (scheduleFilter === 'unscheduled' && t.dueDate !== null) return false;
          if (scheduleFilter === 'director' && !t.needsDirectorDecision) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dir = sortAsc ? 1 : -1;
        if (sortField === 'id') return a.id.localeCompare(b.id) * dir;
        if (sortField === 'title') return a.title.localeCompare(b.title, 'th') * dir;
        if (sortField === 'dueDate') return (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31') * dir;
        if (sortField === 'progress') {
          const pa = getTaskEffectiveProgress(a, activeTasks, state.statuses) ?? -1;
          const pb = getTaskEffectiveProgress(b, activeTasks, state.statuses) ?? -1;
          return (pa - pb) * dir;
        }
        return a.updatedAt.localeCompare(b.updatedAt) * dir;
      });
  }, [
    activeTasks,
    metrics.todayISO,
    scheduleFilter,
    search,
    selectedStatuses,
    selectedWorkstreams,
    sortAsc,
    sortField,
    state,
  ]);

  const toggleMulti = (arr: string[], setArr: React.Dispatch<React.SetStateAction<string[]>>, val: string) => {
    setArr(arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val]);
  };

  const resetFilters = () => {
    setSearch('');
    setSelectedWorkstreams([]);
    setSelectedStatuses([]);
    setScheduleFilter('all');
    setWorkspaceWorkstreamFilter(null);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const st = state.statuses.find((s) => s.id === newStatusId);
    const created = createTask({
      title: newTitle.trim(),
      workstreamId: newWsId,
      statusId: newStatusId,
      priorityId: newPriorityId,
      dueDate: newDueDate || null,
      nextAction: newNextAction.trim(),
      manualProgress: st?.semanticState === 'unverified' ? null : st?.semanticState === 'done' ? 100 : 0,
    });
    setCreateOpen(false);
    setNewTitle('');
    setNewDueDate('');
    setNewNextAction('');
    openTaskDrawer(created.id);
  };

  const activeFilterCount =
    selectedWorkstreams.length +
    selectedStatuses.length +
    (scheduleFilter !== 'all' ? 1 : 0) +
    (search.trim() ? 1 : 0);

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#4E2A0E]">ติดตามงานทั้งหมด</h1>
          <p className="text-sm text-[#7C5D3E] tabular-nums">
            ทั้งหมด {filteredTasks.length} งาน · แตะที่รายการงานเพื่ออัปเดตสถานะหรือแนบเอกสาร
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-[#EFE2C4] bg-white p-1 text-xs">
            <button
              onClick={() => setViewMode('grouped')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap ${
                viewMode === 'grouped' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              แบ่งตามฝ่าย
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap ${
                viewMode === 'list' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
              }`}
            >
              <List className="h-3.5 w-3.5" />
              ตาราง
            </button>
            <button
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold whitespace-nowrap ${
                viewMode === 'kanban' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
              }`}
            >
              <Kanban className="h-3.5 w-3.5" />
              กระดาน
            </button>
          </div>

          {permissions.canEditTasks && (
            <button
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] whitespace-nowrap shadow-xs"
            >
              <Plus className="h-4 w-4 text-[#FDE68A]" />
              เพิ่มงานใหม่
            </button>
          )}
        </div>
      </div>

      {/* Simple Search + Workstream Quick Selector Bar */}
      <div className="rounded-2xl border border-[#EFE2C4] bg-white p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7B56]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ค้นหาชื่องาน หรือผู้รับผิดชอบ..."
              className="w-full rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] pl-10 pr-3 py-2 text-sm text-[#3B2313] focus:border-[#C88A1E] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
              showFilters || activeFilterCount > 0
                ? 'border-[#C88A1E] bg-[#FFF8E6] text-[#8C5214]'
                : 'border-[#E5D3AD] bg-white text-[#4E2A0E] hover:bg-[#FFFBF0]'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            ตัวกรองเพิ่มเติม {activeFilterCount > 0 ? `(${activeFilterCount})` : ''}
          </button>

          {activeFilterCount > 0 && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EFE2C4] px-3.5 py-2 text-xs font-medium text-[#7C5D3E] hover:bg-[#FFF6DD] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              ล้างทั้งหมด
            </button>
          )}
        </div>

        {/* Always-easy 1-click workstream selector */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            onClick={() => {
              setSelectedWorkstreams([]);
              setWorkspaceWorkstreamFilter(null);
            }}
            className={`rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
              selectedWorkstreams.length === 0
                ? 'border-[#8C5214] bg-[#8C5214] text-white'
                : 'border-[#EFE2C4] bg-[#FFFBF0] text-[#4E2A0E] hover:border-[#D49B27]'
            }`}
          >
            ทุกฝ่าย
          </button>
          {state.workstreams
            .filter((w) => !w.archivedAt && w.active)
            .sort((a, b) => a.order - b.order)
            .map((ws) => {
              const active = selectedWorkstreams.includes(ws.id);
              return (
                <button
                  key={ws.id}
                  onClick={() => toggleMulti(selectedWorkstreams, setSelectedWorkstreams, ws.id)}
                  className={`rounded-lg border px-3 py-1.5 font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-[#8C5214] bg-[#8C5214] text-white'
                      : 'border-[#EFE2C4] bg-[#FFFBF0] text-[#4E2A0E] hover:border-[#D49B27]'
                  }`}
                >
                  {ws.name}
                </button>
              );
            })}
        </div>

        {/* Advanced filters hidden until requested */}
        {showFilters && (
          <div className="pt-3 border-t border-[#F4E9CE] flex flex-col sm:flex-row flex-wrap items-start sm:items-center gap-3 text-xs">
            <select
              value={scheduleFilter}
              onChange={(e) => setScheduleFilter(e.target.value as typeof scheduleFilter)}
              className="rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] px-3 py-1.5 text-xs text-[#4E2A0E] focus:border-[#C88A1E] focus:outline-none"
            >
              <option value="all">กำหนดเวลา: ทั้งหมด</option>
              <option value="director">เฉพาะเรื่องรอ ผอ. อนุมัติ</option>
              <option value="overdue">เลยกำหนดส่ง</option>
              <option value="due_soon">ใกล้ครบกำหนด (ใน 7 วัน)</option>
              <option value="unscheduled">ยังไม่กำหนดวันส่ง</option>
            </select>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[#7C5D3E] font-medium">สถานะ:</span>
              {state.statuses
                .filter((s) => s.active)
                .sort((a, b) => a.order - b.order)
                .map((st) => {
                  const active = selectedStatuses.includes(st.id);
                  return (
                    <button
                      key={st.id}
                      onClick={() => toggleMulti(selectedStatuses, setSelectedStatuses, st.id)}
                      className={`rounded-lg border px-2.5 py-1 transition-colors whitespace-nowrap ${
                        active
                          ? 'border-[#4E2A0E] bg-[#4E2A0E] text-white'
                          : 'border-[#EFE2C4] bg-white text-[#7C5D3E] hover:text-[#4E2A0E]'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
            </div>
          </div>
        )}
      </div>

      {/* VIEW 1 (DEFAULT): CLEAN GROUPED BY WORKSTREAM */}
      {viewMode === 'grouped' && (
        <div className="space-y-4">
          {state.workstreams
            .filter((w) => !w.archivedAt && w.active)
            .sort((a, b) => a.order - b.order)
            .map((ws) => {
              const items = filteredTasks.filter((t) => t.workstreamId === ws.id);
              if (selectedWorkstreams.length > 0 && !selectedWorkstreams.includes(ws.id)) return null;
              if (items.length === 0 && activeFilterCount > 0) return null;

              return (
                <div key={ws.id} className="rounded-2xl border border-[#EFE2C4] bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[#F4E9CE] bg-[#FFF9EB] px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-bold text-[#9A5B13]">{ws.code}</span>
                      <h3 className="font-display text-base font-bold text-[#4E2A0E]">{ws.name}</h3>
                    </div>
                    <span className="text-xs font-medium text-[#7C5D3E] tabular-nums">{items.length} งาน</span>
                  </div>

                  {items.length === 0 ? (
                    <div className="px-5 py-5 text-xs text-[#7C5D3E]">ยังไม่มีงานในฝ่ายนี้</div>
                  ) : (
                    <div className="divide-y divide-[#F4E9CE]">
                      {items.map((t) => {
                        const st = getStatusConfig(state, t.statusId);
                        const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
                        const owners = t.ownerIds.map((id) => state.people.find((p) => p.id === id)?.name ?? id);
                        return (
                          <div
                            key={t.id}
                            onClick={() => openTaskDrawer(t.id)}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 cursor-pointer hover:bg-[#FFFBF0] transition-colors"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-[#3B2313] leading-snug">
                                {t.title}
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#7C5D3E]">
                                <span>ผู้รับผิดชอบ: {owners.length > 0 ? owners.join(', ') : t.suggestedRole || 'ยังไม่ระบุ'}</span>
                                {t.dueDate && (
                                  <span className="tabular-nums">กำหนดส่ง: {formatThaiDate(t.dueDate)}</span>
                                )}
                                {t.needsDirectorDecision && (
                                  <span className="font-semibold text-[#B45309]">· รอ ผอ. อนุมัติ</span>
                                )}
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-3 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <select
                                disabled={!permissions.canEditTasks}
                                value={t.statusId}
                                onChange={(e) => {
                                  const nextId = e.target.value;
                                  const nextSt = state.statuses.find((s) => s.id === nextId);
                                  updateTask(t.id, {
                                    statusId: nextId,
                                    manualProgress:
                                      nextSt?.semanticState === 'unverified'
                                        ? null
                                        : nextSt?.semanticState === 'done'
                                        ? 100
                                        : nextSt?.semanticState === 'todo'
                                        ? 0
                                        : t.manualProgress,
                                  });
                                }}
                                style={{ color: st.color }}
                                className="rounded-xl border border-[#E5D3AD] bg-white px-3 py-1.5 text-xs font-semibold focus:border-[#C88A1E] focus:outline-none disabled:bg-[#FFFBF0]"
                              >
                                {state.statuses
                                  .filter((s) => s.active)
                                  .sort((a, b) => a.order - b.order)
                                  .map((s) => (
                                    <option key={s.id} value={s.id} className="text-[#3B2313]">
                                      {s.label}
                                    </option>
                                  ))}
                              </select>

                              <span className="w-20 text-right text-xs font-bold tabular-nums text-[#4E2A0E]">
                                {eff !== null ? `${eff}%` : 'ยังไม่รายงาน'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      )}

      {/* VIEW 2: TABLE */}
      {viewMode === 'list' && (
        <div className="overflow-x-auto rounded-2xl border border-[#EFE2C4] bg-white">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#EFE2C4] bg-[#FFF9EB] text-[#7C5D3E]">
                <th className="px-4 py-3 font-semibold">
                  <button onClick={() => handleSort('title')} className="inline-flex items-center gap-1 hover:text-[#4E2A0E]">
                    ชื่องาน
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 font-semibold">ฝ่าย</th>
                <th className="px-3 py-3 font-semibold">ผู้รับผิดชอบ</th>
                <th className="px-3 py-3 font-semibold">สถานะ</th>
                <th className="px-3 py-3 font-semibold text-right">
                  <button onClick={() => handleSort('progress')} className="inline-flex items-center gap-1 hover:text-[#4E2A0E]">
                    ความคืบหน้า
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">
                  <button onClick={() => handleSort('dueDate')} className="inline-flex items-center gap-1 hover:text-[#4E2A0E]">
                    กำหนดส่ง
                    <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F4E9CE]">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#7C5D3E]">
                    ไม่พบรายการงานที่ค้นหา
                  </td>
                </tr>
              ) : (
                filteredTasks.map((t) => {
                  const ws = state.workstreams.find((w) => w.id === t.workstreamId);
                  const st = getStatusConfig(state, t.statusId);
                  const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
                  const sched = getTaskScheduleFlag(t, st.semanticState, metrics.todayISO);
                  const owners = t.ownerIds.map((id) => state.people.find((p) => p.id === id)?.name ?? id);

                  return (
                    <tr
                      key={t.id}
                      onClick={() => openTaskDrawer(t.id)}
                      className="cursor-pointer hover:bg-[#FFFBF0] transition-colors"
                    >
                      <td className="px-4 py-3 max-w-md">
                        <div className="text-sm font-semibold text-[#3B2313] leading-snug">{t.title}</div>
                        {t.needsDirectorDecision && (
                          <div className="mt-0.5 text-[11px] font-semibold text-[#B45309]">รอ ผอ. พิจารณา</div>
                        )}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-[#7C5D3E]">
                        {ws?.name ?? t.workstreamId}
                      </td>
                      <td className="px-3 py-3 max-w-[160px] truncate text-[#3B2313]">
                        {owners.length > 0 ? owners.join(', ') : t.suggestedRole || 'ยังไม่ระบุ'}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        <select
                          disabled={!permissions.canEditTasks}
                          value={t.statusId}
                          onChange={(e) => {
                            const nextId = e.target.value;
                            const nextSt = state.statuses.find((s) => s.id === nextId);
                            updateTask(t.id, {
                              statusId: nextId,
                              manualProgress:
                                nextSt?.semanticState === 'unverified'
                                  ? null
                                  : nextSt?.semanticState === 'done'
                                  ? 100
                                  : nextSt?.semanticState === 'todo'
                                  ? 0
                                  : t.manualProgress,
                            });
                          }}
                          style={{ color: st.color }}
                          className="rounded-lg border border-[#E5D3AD] bg-white px-2.5 py-1 text-xs font-semibold focus:border-[#C88A1E] focus:outline-none"
                        >
                          {state.statuses
                            .filter((s) => s.active)
                            .sort((a, b) => a.order - b.order)
                            .map((s) => (
                              <option key={s.id} value={s.id} className="text-[#3B2313]">
                                {s.label}
                              </option>
                            ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums whitespace-nowrap font-semibold text-[#4E2A0E]">
                        {eff !== null ? `${eff}%` : 'ยังไม่รายงาน'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        <span
                          className={
                            sched === 'overdue'
                              ? 'font-semibold text-[#DC2626]'
                              : sched === 'due_today' || sched === 'due_soon'
                              ? 'font-semibold text-[#B45309]'
                              : 'text-[#7C5D3E]'
                          }
                        >
                          {formatThaiDate(t.dueDate)}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW 3: KANBAN BOARD */}
      {viewMode === 'kanban' && (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {state.statuses
            .filter((s) => s.active && s.semanticState !== 'cancelled')
            .sort((a, b) => a.order - b.order)
            .map((st) => {
              const cols = filteredTasks.filter((t) => t.statusId === st.id);
              return (
                <div
                  key={st.id}
                  className="flex w-72 shrink-0 flex-col rounded-2xl border border-[#EFE2C4] bg-[#FFF9EB]"
                >
                  <div className="flex items-center justify-between border-b border-[#EFE2C4] px-4 py-3">
                    <span className="text-xs font-bold" style={{ color: st.color }}>
                      {st.label}
                    </span>
                    <span className="text-xs font-semibold text-[#7C5D3E] tabular-nums">{cols.length}</span>
                  </div>
                  <div className="p-2.5 space-y-2.5 max-h-[65vh] overflow-y-auto">
                    {cols.map((t) => {
                      const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
                      const ws = state.workstreams.find((w) => w.id === t.workstreamId);
                      return (
                        <button
                          key={t.id}
                          onClick={() => openTaskDrawer(t.id)}
                          className="w-full rounded-xl border border-[#EFE2C4] bg-white p-3.5 text-left hover:border-[#D49B27] transition-colors"
                        >
                          <div className="flex items-center justify-between text-[11px] text-[#9A5B13] font-semibold">
                            <span className="truncate">{ws?.name ?? t.workstreamId}</span>
                            <span className="tabular-nums shrink-0 ml-2">
                              {eff !== null ? `${eff}%` : 'ยังไม่รายงาน'}
                            </span>
                          </div>
                          <div className="mt-1.5 text-xs font-semibold text-[#3B2313] leading-snug">
                            {t.title}
                          </div>
                          <div className="mt-2 flex items-center justify-between text-[11px] text-[#7C5D3E]">
                            <span className="truncate">{t.suggestedRole || '—'}</span>
                            <span className="tabular-nums shrink-0">{formatThaiDate(t.dueDate)}</span>
                          </div>
                        </button>
                      );
                    })}
                    {cols.length === 0 && (
                      <div className="py-6 text-center text-xs text-[#7C5D3E]">ไม่มีรายการ</div>
                    )}
                  </div>
                </div>
              );
            })}
        </div>
      )}

      {/* Create Task Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A0B]/45 backdrop-blur-xs p-4">
          <form
            onSubmit={handleCreateSubmit}
            className="w-full max-w-lg rounded-2xl border border-[#EFE2C4] bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#EFE2C4] px-6 py-4 bg-[#FFF9EB] rounded-t-2xl">
              <h2 className="font-display text-base font-bold text-[#4E2A0E]">เพิ่มงานใหม่</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-[#7C5D3E] hover:bg-[#F3E2BA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">ชื่องาน *</label>
                <input
                  required
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="ระบุชื่อกิจกรรมหรืองานที่ต้องทำ..."
                  className="w-full rounded-xl border border-[#E5D3AD] px-3.5 py-2.5 text-sm focus:border-[#C88A1E] focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">ฝ่ายที่รับผิดชอบ</label>
                  <select
                    value={newWsId}
                    onChange={(e) => setNewWsId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] bg-white px-3 py-2 text-sm focus:border-[#C88A1E] focus:outline-none"
                  >
                    {state.workstreams
                      .filter((w) => !w.archivedAt && w.active)
                      .sort((a, b) => a.order - b.order)
                      .map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">สถานะเริ่มต้น</label>
                  <select
                    value={newStatusId}
                    onChange={(e) => setNewStatusId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] bg-white px-3 py-2 text-sm focus:border-[#C88A1E] focus:outline-none"
                  >
                    {state.statuses
                      .filter((s) => s.active)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">ความเร่งด่วน</label>
                  <select
                    value={newPriorityId}
                    onChange={(e) => setNewPriorityId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] bg-white px-3 py-2 text-sm focus:border-[#C88A1E] focus:outline-none"
                  >
                    {state.priorities
                      .filter((p) => p.active)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">กำหนดส่ง (ถ้ามี)</label>
                  <input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2 text-sm tabular-nums focus:border-[#C88A1E] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#7C5D3E] mb-1">สิ่งที่จะทำต่อ (Next Action)</label>
                <input
                  type="text"
                  value={newNextAction}
                  onChange={(e) => setNewNextAction(e.target.value)}
                  placeholder="ขั้นตอนแรกที่ต้องดำเนินการ..."
                  className="w-full rounded-xl border border-[#E5D3AD] px-3.5 py-2 text-sm focus:border-[#C88A1E] focus:outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EFE2C4] bg-[#FFF9EB] px-6 py-3.5 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-xl border border-[#E5D3AD] bg-white px-4 py-2 text-xs font-medium text-[#7C5D3E] hover:bg-[#FFF6DD]"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#8C5214] px-5 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D]"
              >
                บันทึกงานใหม่
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
