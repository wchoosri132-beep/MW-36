import React, { useState } from 'react';
import { BookOpenCheck, CheckCircle2, Plus } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { formatThaiDate } from '../../services/progressEngine';

export const MeetingDecisionLog: React.FC = () => {
  const {
    state,
    permissions,
    addMeeting,
    addMeetingDecision,
    updateMeetingDecision,
    openTaskDrawer,
  } = useHub();

  const [showNewMeeting, setShowNewMeeting] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mDate, setMDate] = useState(new Date().toISOString().slice(0, 10));
  const [mStart, setMStart] = useState('09:30');
  const [mEnd, setMEnd] = useState('11:30');
  const [mLocation, setMLocation] = useState('ห้องประชุมวาง โรงพยาบาลแม่วาง');
  const [mParticipants, setMParticipants] = useState('');
  const [mAgenda, setMAgenda] = useState('');
  const [mMinutes, setMMinutes] = useState('');

  const [addingDecisionForId, setAddingDecisionForId] = useState<string | null>(null);
  const [decText, setDecText] = useState('');
  const [decNote, setDecNote] = useState('');
  const [alsoCreateTask, setAlsoCreateTask] = useState(true);
  const [decWorkstream, setDecWorkstream] = useState('WS01');

  const handleAddMeeting = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim()) return;
    addMeeting({
      eventId: null,
      title: mTitle.trim(),
      date: mDate,
      startTime: mStart,
      endTime: mEnd,
      location: mLocation.trim(),
      participants: mParticipants
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      agenda: mAgenda.trim(),
      minutes: mMinutes.trim(),
      evidenceStatus: 'documented',
      sourceIds: [],
      decisions: [],
    });
    setMTitle('');
    setMParticipants('');
    setMAgenda('');
    setMMinutes('');
    setShowNewMeeting(false);
  };

  const handleAddDecision = (e: React.FormEvent, meetingId: string) => {
    e.preventDefault();
    if (!decText.trim()) return;
    addMeetingDecision(
      meetingId,
      {
        text: decText.trim(),
        decisionStatus: permissions.canApproveDirector ? 'approved' : 'pending',
        approvedBy: permissions.canApproveDirector ? state.activeActorName : null,
        approvedAt: permissions.canApproveDirector ? new Date().toISOString().slice(0, 10) : null,
        actionTaskId: null,
        evidenceNote: decNote.trim(),
      },
      alsoCreateTask ? { workstreamId: decWorkstream, title: decText.trim() } : undefined
    );
    setDecText('');
    setDecNote('');
    setAddingDecisionForId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#4E2A0E]">Meeting & Decision Log — บันทึกประชุมและมติสำคัญ</h1>
          <p className="mt-0.5 text-xs text-[#7C5D3E]">
            แยกกำหนดการในปฏิทินออกจากผลการประชุมจริง พร้อมเชื่อมโยงมติสู่รายการงานติดตามใน Workspace โดยไม่สร้างงานซ้ำ
          </p>
        </div>
        {permissions.canEditTasks && (
          <button
            onClick={() => setShowNewMeeting(!showNewMeeting)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#8C5214] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#6E3E0D] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            บันทึกการประชุมใหม่
          </button>
        )}
      </div>

      {showNewMeeting && (
        <form onSubmit={handleAddMeeting} className="rounded-xl border border-[#EFE2C4] bg-white p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-[#4E2A0E]">เพิ่มบันทึกการประชุมจริง</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              type="text"
              placeholder="หัวข้อการประชุม *"
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EFE2C4] px-3 py-2"
            />
            <input
              required
              type="date"
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
              className="rounded-lg border border-[#EFE2C4] px-3 py-2 tabular-nums"
            />
            <div className="flex gap-2">
              <input
                type="time"
                value={mStart}
                onChange={(e) => setMStart(e.target.value)}
                className="w-1/2 rounded-lg border border-[#EFE2C4] px-2 py-2 tabular-nums"
              />
              <input
                type="time"
                value={mEnd}
                onChange={(e) => setMEnd(e.target.value)}
                className="w-1/2 rounded-lg border border-[#EFE2C4] px-2 py-2 tabular-nums"
              />
            </div>
            <input
              type="text"
              placeholder="สถานที่ประชุม"
              value={mLocation}
              onChange={(e) => setMLocation(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EFE2C4] px-3 py-2"
            />
            <input
              type="text"
              placeholder="ผู้เข้าร่วม (คั่นด้วยจุลภาค ,)"
              value={mParticipants}
              onChange={(e) => setMParticipants(e.target.value)}
              className="sm:col-span-2 rounded-lg border border-[#EFE2C4] px-3 py-2"
            />
            <input
              type="text"
              placeholder="วาระการประชุมหลัก"
              value={mAgenda}
              onChange={(e) => setMAgenda(e.target.value)}
              className="sm:col-span-4 rounded-lg border border-[#EFE2C4] px-3 py-2"
            />
            <textarea
              rows={3}
              placeholder="สรุปสาระสำคัญและผลการหารือ..."
              value={mMinutes}
              onChange={(e) => setMMinutes(e.target.value)}
              className="sm:col-span-4 rounded-lg border border-[#EFE2C4] px-3 py-2"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewMeeting(false)}
              className="rounded-lg border border-[#EFE2C4] px-3.5 py-2 text-[#7C5D3E]"
            >
              ยกเลิก
            </button>
            <button type="submit" className="rounded-lg bg-[#8C5214] px-4 py-2 font-medium text-white">
              บันทึกการประชุม
            </button>
          </div>
        </form>
      )}

      {/* Meetings List */}
      <div className="space-y-4">
        {state.meetings.map((mt) => (
          <div key={mt.id} className="rounded-xl border border-[#EFE2C4] bg-white overflow-hidden">
            <div className="border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <div className="text-xs text-[#7C5D3E] font-mono">
                  {mt.id} · {formatThaiDate(mt.date, true)} ({mt.startTime}–{mt.endTime} น.) · {mt.location}
                </div>
                <h2 className="mt-0.5 text-base font-semibold text-[#4E2A0E]">{mt.title}</h2>
              </div>
              {permissions.canEditTasks && (
                <button
                  onClick={() =>
                    setAddingDecisionForId(addingDecisionForId === mt.id ? null : mt.id)
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#8C5214] px-3 py-1.5 text-xs font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  เพิ่มมติ / Action Item
                </button>
              )}
            </div>

            <div className="p-5 space-y-4 text-xs">
              {mt.participants.length > 0 && (
                <div>
                  <span className="font-semibold text-[#4E2A0E]">ผู้เข้าร่วมประชุมตามบันทึก: </span>
                  <span className="text-[#7C5D3E]">{mt.participants.join(' · ')}</span>
                </div>
              )}
              {mt.agenda && (
                <div>
                  <span className="font-semibold text-[#4E2A0E]">วาระ: </span>
                  <span className="text-[#7C5D3E]">{mt.agenda}</span>
                </div>
              )}
              {mt.minutes && (
                <div className="rounded-lg bg-[#FFF9EB] border border-[#EFE2C4] p-3.5 text-[#4E2A0E] leading-relaxed">
                  {mt.minutes}
                </div>
              )}

              {/* Add Decision Form */}
              {addingDecisionForId === mt.id && (
                <form
                  onSubmit={(e) => handleAddDecision(e, mt.id)}
                  className="rounded-xl border border-[#8C5214]/40 bg-[#FFF9EB] p-4 space-y-3"
                >
                  <div className="font-semibold text-[#4E2A0E]">บันทึกมติและ Action Item ใหม่</div>
                  <input
                    required
                    type="text"
                    placeholder="ข้อความมติ / เรื่องที่มอบหมาย *"
                    value={decText}
                    onChange={(e) => setDecText(e.target.value)}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2"
                  />
                  <input
                    type="text"
                    placeholder="หมายเหตุหลักฐาน / กรอบเวลาที่ตกลง"
                    value={decNote}
                    onChange={(e) => setDecNote(e.target.value)}
                    className="w-full rounded-lg border border-[#EFE2C4] bg-white px-3 py-2"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex items-center gap-2 cursor-pointer text-[#4E2A0E]">
                        <input
                          type="checkbox"
                          checked={alsoCreateTask}
                          onChange={(e) => setAlsoCreateTask(e.target.checked)}
                          className="rounded accent-[#8C5214]"
                        />
                        สร้างรายการงานใน Project Workspace พร้อมเชื่อมโยงทันที
                      </label>
                      {alsoCreateTask && (
                        <select
                          value={decWorkstream}
                          onChange={(e) => setDecWorkstream(e.target.value)}
                          className="rounded-lg border border-[#EFE2C4] bg-white px-2.5 py-1.5"
                        >
                          {state.workstreams.filter((w) => !w.archivedAt).map((w) => (
                            <option key={w.id} value={w.id}>
                              {w.code} — {w.name}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    <button type="submit" className="rounded-lg bg-[#8C5214] px-4 py-1.5 font-medium text-white">
                      บันทึกมติ
                    </button>
                  </div>
                </form>
              )}

              {/* Decisions List */}
              <div className="space-y-2">
                <div className="font-semibold text-[#4E2A0E] flex items-center gap-1.5">
                  <BookOpenCheck className="h-4 w-4 text-[#8C5214]" />
                  มติที่ประชุมและ Action Items ({mt.decisions.length})
                </div>
                <div className="divide-y divide-[#EFE2C4] rounded-xl border border-[#EFE2C4]">
                  {mt.decisions.map((d) => {
                    const linkedTask = d.actionTaskId
                      ? state.tasks.find((t) => t.id === d.actionTaskId)
                      : null;
                    return (
                      <div key={d.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#7C5D3E]">
                            <span className="font-mono font-semibold text-[#8C5214]">{d.id}</span>
                            <span>·</span>
                            <span
                              className={
                                d.decisionStatus === 'approved'
                                  ? 'text-[#15803D] font-medium'
                                  : 'text-[#B45309] font-medium'
                              }
                            >
                              {d.decisionStatus === 'approved'
                                ? `อนุมัติแล้ว (${d.approvedBy ?? 'ที่ประชุม'})`
                                : 'รอการอนุมัติ'}
                            </span>
                          </div>
                          <div className="text-sm font-medium text-[#4E2A0E]">{d.text}</div>
                          {d.evidenceNote && <div className="text-[#7C5D3E]">{d.evidenceNote}</div>}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {d.decisionStatus !== 'approved' && permissions.canApproveDirector && (
                            <button
                              onClick={() =>
                                updateMeetingDecision(mt.id, d.id, {
                                  decisionStatus: 'approved',
                                  approvedBy: state.activeActorName,
                                  approvedAt: new Date().toISOString().slice(0, 10),
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-[#8C5214] px-2.5 py-1.5 font-medium text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              อนุมัติมติ
                            </button>
                          )}
                          {linkedTask && (
                            <button
                              onClick={() => openTaskDrawer(linkedTask.id)}
                              className="rounded-lg border border-[#8C5214] px-2.5 py-1.5 font-medium text-[#8C5214] hover:bg-[#8C5214]/10 whitespace-nowrap"
                            >
                              ติดตามงาน {linkedTask.id} →
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
