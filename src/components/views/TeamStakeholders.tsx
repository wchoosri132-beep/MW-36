import React, { useState } from 'react';
import { Building2, Lock, Plus, Users } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { formatThaiDate, getStatusConfig, getTaskEffectiveProgress } from '../../services/progressEngine';
import type { Stakeholder } from '../../types/mw36';

const CONTACT_STATUS_LABELS: Record<Stakeholder['contactStatus'], { label: string; color: string }> = {
  unverified: { label: 'รอยืนยันข้อมูล', color: '#64748B' },
  proposed: { label: 'รายชื่อเสนอประสาน', color: '#0369A1' },
  contacted: { label: 'ติดต่อแล้ว (รอตอบรับ)', color: '#B45309' },
  confirmed: { label: 'ยืนยันเข้าร่วมแล้ว', color: '#15803D' },
  declined: { label: 'ไม่สะดวกเข้าร่วม', color: '#B91C1C' },
};

export const TeamStakeholders: React.FC = () => {
  const {
    state,
    permissions,
    addPerson,
    addStakeholder,
    updateStakeholder,
    addStakeholderLog,
    openTaskDrawer,
  } = useHub();

  const [tab, setTab] = useState<'team' | 'stakeholders'>('team');
  const [showAddPerson, setShowAddPerson] = useState(false);
  const [pName, setPName] = useState('');
  const [pTitle, setPTitle] = useState('');
  const [pRole, setPRole] = useState('');
  const [pTeamId, setPTeamId] = useState(state.teams[0]?.id ?? '');
  const [pContact, setPContact] = useState('');

  const [showAddStakeholder, setShowAddStakeholder] = useState(false);
  const [sName, setSName] = useState('');
  const [sCategory, setSCategory] = useState('ชุมชน');
  const [sNotes, setSNotes] = useState('');

  const [activeLogStakeholderId, setActiveLogStakeholderId] = useState<string | null>(null);
  const [logSummary, setLogSummary] = useState('');
  const [logOutcome, setLogOutcome] = useState('');
  const [logNextDate, setLogNextDate] = useState('');

  const activeTasks = state.tasks.filter((t) => !t.archivedAt);

  const handleAddPerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pName.trim()) return;
    addPerson({
      name: pName,
      title: pTitle,
      role: pRole,
      teamId: pTeamId || null,
      contactInfo: pContact,
    });
    setPName('');
    setPTitle('');
    setPRole('');
    setPContact('');
    setShowAddPerson(false);
  };

  const handleAddStakeholder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) return;
    addStakeholder({
      name: sName,
      category: sCategory,
      contactStatus: 'proposed',
      notes: sNotes,
    });
    setSName('');
    setSNotes('');
    setShowAddStakeholder(false);
  };

  const handleAddLog = (e: React.FormEvent, stakeholderId: string) => {
    e.preventDefault();
    if (!logSummary.trim()) return;
    addStakeholderLog(stakeholderId, {
      date: new Date().toISOString().slice(0, 10),
      summary: logSummary.trim(),
      outcome: logOutcome.trim(),
      nextContactDate: logNextDate || null,
    });
    setLogSummary('');
    setLogOutcome('');
    setLogNextDate('');
    setActiveLogStakeholderId(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#4E2A0E]">Team & Stakeholders — คณะทำงานและภาคีเครือข่าย</h1>
          <p className="mt-0.5 text-xs text-[#7C5D3E] flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 text-[#B87414]" />
            ข้อมูลติดต่อส่วนบุคคลจำกัดสิทธิ์ภายในเท่านั้น ห้ามเผยแพร่ผ่านสื่อสาธารณะหรือ LINE OA โดยอัตโนมัติ
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#EFE2C4] bg-white p-1 text-xs">
          <button
            onClick={() => setTab('team')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'team' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E]'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            คณะกรรมการและคณะทำงาน ({state.people.length})
          </button>
          <button
            onClick={() => setTab('stakeholders')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium whitespace-nowrap ${
              tab === 'stakeholders' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E]'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            ภาคีเครือข่าย ({state.stakeholders.length})
          </button>
        </div>
      </div>

      {tab === 'team' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 text-xs text-[#7C5D3E]">
            <span>
              <strong className="text-[#4E2A0E]">หมายเหตุข้อมูลตั้งต้น:</strong> ระบบไม่สร้างรายชื่อบุคลากรสมมติ มีเฉพาะ นพ.วิทิต ชูศรียิ่ง ตามบันทึกประชุม 27 ต.ค. 2569 — กรุณาเพิ่มรายชื่อคณะทำงานจริงเมื่อได้รับคำสั่งแต่งตั้ง
            </span>
            {permissions.canEditTasks && (
              <button
                onClick={() => setShowAddPerson(!showAddPerson)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มรายชื่อคณะทำงาน
              </button>
            )}
          </div>

          {showAddPerson && (
            <form onSubmit={handleAddPerson} className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3 text-xs">
              <h3 className="text-sm font-semibold text-[#4E2A0E]">เพิ่มรายชื่อกรรมการ / เจ้าของงาน</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <input
                  required
                  type="text"
                  placeholder="ชื่อ-นามสกุล *"
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="ตำแหน่งในโรงพยาบาล"
                  value={pTitle}
                  onChange={(e) => setPTitle(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="บทบาทในโครงการ 36 ปี"
                  value={pRole}
                  onChange={(e) => setPRole(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <select
                  value={pTeamId}
                  onChange={(e) => setPTeamId(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                >
                  {state.teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="ช่องทางติดต่อที่ได้รับอนุญาต (ภายใน)"
                  value={pContact}
                  onChange={(e) => setPContact(e.target.value)}
                  className="rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddPerson(false)}
                    className="rounded-lg border border-[#EFE2C4] px-3 py-2 text-[#7C5D3E]"
                  >
                    ยกเลิก
                  </button>
                  <button type="submit" className="rounded-lg bg-[#8C5214] px-4 py-2 font-medium text-white">
                    บันทึกชื่อ
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* People Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.people.map((person) => {
              const myTasks = activeTasks.filter((t) => t.ownerIds.includes(person.id));
              const tm = state.teams.find((x) => x.id === person.teamId);
              return (
                <div key={person.id} className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-[#4E2A0E]">{person.name}</h3>
                      <div className="text-xs text-[#7C5D3E]">
                        {person.title || '—'} · {person.role || 'คณะทำงาน'}
                      </div>
                      {tm && <div className="text-xs text-[#8C5214] mt-0.5">{tm.name}</div>}
                    </div>
                    <span className="text-xs font-medium tabular-nums text-[#7C5D3E]">
                      รับผิดชอบ {myTasks.length} งาน
                    </span>
                  </div>

                  {person.contactInfo && (
                    <div className="text-xs text-[#7C5D3E] border-t border-[#FDF2D4] pt-2">
                      ติดต่อ (จำกัดสิทธิ์): {person.contactInfo}
                    </div>
                  )}

                  {myTasks.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#FDF2D4] pt-2.5">
                      {myTasks.slice(0, 4).map((t) => {
                        const st = getStatusConfig(state, t.statusId);
                        const eff = getTaskEffectiveProgress(t, activeTasks, state.statuses);
                        return (
                          <button
                            key={t.id}
                            onClick={() => openTaskDrawer(t.id)}
                            className="flex w-full items-center justify-between text-left text-xs hover:text-[#8C5214]"
                          >
                            <span className="truncate">{t.title}</span>
                            <span className="ml-2 shrink-0 tabular-nums text-[#7C5D3E]">
                              {st.label} · {eff !== null ? `${eff}%` : 'null'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* 8 Workstream Teams Overview */}
          <div className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs font-semibold text-[#4E2A0E]">
              โครงสร้างทีมตาม 8 กลุ่มงาน (Workstream Teams)
            </div>
            <div className="divide-y divide-[#EFE2C4]">
              {state.teams.map((tm) => {
                const members = state.people.filter((p) => p.teamId === tm.id);
                const wsTasksCount = activeTasks.filter((t) => t.workstreamId === tm.workstreamId).length;
                return (
                  <div key={tm.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                    <div>
                      <div className="font-semibold text-[#4E2A0E]">{tm.name}</div>
                      <div className="text-[#7C5D3E]">{tm.description}</div>
                    </div>
                    <div className="text-[#7C5D3E] tabular-nums shrink-0">
                      สมาชิกที่บันทึกแล้ว {members.length} คน · งานในกลุ่ม {wsTasksCount} งาน
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'stakeholders' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3.5 text-xs text-[#7C5D3E]">
            <span>
              แยกสถานะ <strong className="text-[#4E2A0E]">เสนอประสาน / ติดต่อแล้ว / ยืนยันเข้าร่วม</strong> ชัดเจน — ไม่ถือว่ารายชื่อในร่างตอบรับเข้าร่วมแล้วจนกว่าจะบันทึกหลักฐานการติดต่อ
            </span>
            {permissions.canEditTasks && (
              <button
                onClick={() => setShowAddStakeholder(!showAddStakeholder)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" />
                เพิ่มภาคีเครือข่าย
              </button>
            )}
          </div>

          {showAddStakeholder && (
            <form onSubmit={handleAddStakeholder} className="rounded-xl border border-[#EFE2C4] bg-white p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
              <input
                required
                type="text"
                placeholder="ชื่อองค์กร / วัด / ผู้สนับสนุน *"
                value={sName}
                onChange={(e) => setSName(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
              />
              <select
                value={sCategory}
                onChange={(e) => setSCategory(e.target.value)}
                className="rounded-lg border border-[#EFE2C4] bg-white px-3 py-2 focus:border-[#8C5214] focus:outline-none"
              >
                {['สงฆ์', 'ภาครัฐ', 'ท้องถิ่น', 'เอกชน', 'การศึกษา', 'ชุมชน'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <button type="submit" className="rounded-lg bg-[#8C5214] px-4 py-2 font-medium text-white">
                บันทึกภาคี
              </button>
              <input
                type="text"
                placeholder="หมายเหตุ / แนวทางการประสาน"
                value={sNotes}
                onChange={(e) => setSNotes(e.target.value)}
                className="sm:col-span-4 rounded-lg border border-[#EFE2C4] px-3 py-2 focus:border-[#8C5214] focus:outline-none"
              />
            </form>
          )}

          <div className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4] bg-white">
            {state.stakeholders.map((st) => {
              const badge = CONTACT_STATUS_LABELS[st.contactStatus];
              return (
                <div key={st.id} className="p-5 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C5D3E]">
                        <span className="font-mono">{st.id}</span>
                        <span>·</span>
                        <span>ประเภท: {st.category}</span>
                        <span>·</span>
                        <span className="font-medium" style={{ color: badge.color }}>
                          {badge.label}
                        </span>
                        {st.nextContactDate && (
                          <>
                            <span>·</span>
                            <span className="tabular-nums">นัดติดตามถัดไป: {formatThaiDate(st.nextContactDate)}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-sm font-semibold text-[#4E2A0E]">{st.name}</h3>
                      {st.notes && <p className="text-xs text-[#7C5D3E]">{st.notes}</p>}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                      <select
                        disabled={!permissions.canEditTasks}
                        value={st.contactStatus}
                        onChange={(e) => {
                          const next = e.target.value as Stakeholder['contactStatus'];
                          updateStakeholder(st.id, {
                            contactStatus: next,
                            confirmed: next === 'confirmed' ? true : next === 'declined' ? false : null,
                          });
                        }}
                        className="rounded-lg border border-[#EFE2C4] bg-white px-2.5 py-1.5 focus:border-[#8C5214] focus:outline-none"
                      >
                        {Object.entries(CONTACT_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v.label}
                          </option>
                        ))}
                      </select>

                      {permissions.canEditTasks && (
                        <button
                          onClick={() =>
                            setActiveLogStakeholderId(activeLogStakeholderId === st.id ? null : st.id)
                          }
                          className="rounded-lg border border-[#8C5214] px-3 py-1.5 font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
                        >
                          + บันทึกการติดต่อ ({st.logs.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {activeLogStakeholderId === st.id && (
                    <form
                      onSubmit={(e) => handleAddLog(e, st.id)}
                      className="rounded-lg border border-[#EFE2C4] bg-[#FFF9EB] p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs"
                    >
                      <input
                        required
                        type="text"
                        placeholder="สรุปการติดต่อ / ประเด็นที่หารือ *"
                        value={logSummary}
                        onChange={(e) => setLogSummary(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5"
                      />
                      <input
                        type="date"
                        value={logNextDate}
                        onChange={(e) => setLogNextDate(e.target.value)}
                        title="นัดหมายครั้งถัดไป"
                        className="rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5 tabular-nums"
                      />
                      <input
                        type="text"
                        placeholder="ผลตอบรับ / สิ่งที่ต้องเตรียมต่อ"
                        value={logOutcome}
                        onChange={(e) => setLogOutcome(e.target.value)}
                        className="sm:col-span-2 rounded-lg border border-[#EFE2C4] bg-white px-3 py-1.5"
                      />
                      <button type="submit" className="rounded-lg bg-[#8C5214] px-3 py-1.5 font-medium text-white">
                        บันทึกประวัติติดต่อ
                      </button>
                    </form>
                  )}

                  {st.logs.length > 0 && (
                    <div className="space-y-1.5 border-t border-[#FDF2D4] pt-2 text-xs">
                      {st.logs.map((l) => (
                        <div key={l.id} className="text-[#7C5D3E]">
                          <span className="tabular-nums font-medium text-[#4E2A0E]">{formatThaiDate(l.date)}</span>
                          {' — '}
                          {l.summary}
                          {l.outcome ? ` · ผล: ${l.outcome}` : ''}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
