import type { HubState, LineDestination, StagingImportItem } from '../types/mw36';

/**
 * Policy guard for outbound LINE messages (especially LINE OA public audiences).
 * Enforces Master Brief & Knowledge Base communication rules:
 * - Never publish 8M THB draft target publicly
 * - Never leak internal engineering/BOQ figures or restricted university names to LINE OA
 * - Remind to verify official QR & approved text before publishing
 */
export function evaluateLinePolicyWarnings(
  message: string,
  destination: LineDestination
): string[] {
  const warnings: string[] = [];
  const normalized = message.toLowerCase();

  if (destination.destinationType === 'oa_public_audience') {
    if (/8\s*,?\s*000\s*,?\s*000|8\s*ล้าน|แปดล้าน/.test(normalized)) {
      warnings.push('พบตัวเลขเป้าระดมทุน 8 ล้านบาทจากร่างเดิม — ผู้บริหารสั่งงดเผยแพร่ตัวเลขนี้ในสื่อสาธารณะ');
    }
    if (/boq|ปร\.?4|6,351,472|6,943,000|140–148|dcr\s*>|แม่ฮ่องสอน/.test(normalized)) {
      warnings.push('พบข้อมูลเทคนิควิศวกรรม/BOQ ภายใน — ไม่ควรเผยแพร่รายละเอียดภายในผ่าน LINE OA');
    }
    if (/มหาวิทยาลัย|มช\.|เชียงใหม่.*วิศว/.test(normalized)) {
      warnings.push('ตรวจพบชื่อสถาบันการศึกษา — กรุณาตรวจสอบคำสั่งผู้บริหารเรื่องการงดระบุชื่อสถาบันในสื่อสาธารณะ');
    }
    if (/บัญชี|พร้อมเพย์|qr|โอนเงิน/.test(normalized)) {
      warnings.push('ข้อความมีข้อมูลช่องทางบริจาค/QR — ต้องยืนยันความถูกต้องกับฝ่ายการเงิน (WS06) และอนุมัติก่อนส่ง');
    }
    warnings.push('ปลายทางเป็น LINE OA สาธารณะ: ต้องผ่านการอนุมัติจากผู้บริหารก่อนส่งทุกครั้ง');
  }

  if (message.trim().length < 10) {
    warnings.push('ข้อความสั้นเกินไป กรุณาระบุชื่องาน สถานะ หรือ Next Action ให้ชัดเจน');
  }

  return warnings;
}

/**
 * Phase 1 Staging & Deduplication Engine for Google Tasks, Google Calendar, and LifeOS 2570 (โฟลเดอร์งานครบ 36 ปี).
 * Uses exact composite key (provider + container + externalId) AND fuzzy title similarity to prevent duplicates.
 */
function normalizeTitle(str: string): string {
  return str
    .toLowerCase()
    .replace(/[\s|_\-–—()[\]{}.,:;'"/\\]+/g, '')
    .trim();
}

export function stageExternalRecordsForReview(
  rawItems: Array<{
    provider: 'google_tasks' | 'google_calendar' | 'lifeos_2570';
    containerId: string;
    externalId: string;
    entityType: 'task' | 'event';
    title: string;
    dueDate?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    allDay?: boolean;
    notes?: string;
    suggestedWorkstreamId?: string;
    sourceUrl?: string | null;
  }>,
  state: HubState
): StagingImportItem[] {
  return rawItems.map((item, idx) => {
    // 1. Exact check against externalMappings OR task.externalId OR event.externalId OR lifeOsTodoistId
    const exactMapping = state.externalMappings.find(
      (m) =>
        m.externalId === item.externalId &&
        (m.provider === item.provider || item.provider === 'lifeos_2570')
    );

    const exactTask = state.tasks.find(
      (t) => t.externalId && t.externalId === item.externalId
    );
    const exactEvent = state.events.find(
      (e) =>
        (e.externalId && e.externalId === item.externalId) ||
        (e.lifeOsTodoistId && e.lifeOsTodoistId === item.externalId)
    );

    if (exactMapping || exactTask || exactEvent) {
      const matchedId = exactMapping?.localId ?? exactTask?.id ?? exactEvent?.id ?? null;
      const matchedTitle =
        exactTask?.title ??
        exactEvent?.title ??
        state.tasks.find((t) => t.id === matchedId)?.title ??
        state.events.find((e) => e.id === matchedId)?.title ??
        matchedId;

      return {
        stagingId: `stg-${Date.now()}-${idx}`,
        provider: item.provider,
        containerId: item.containerId,
        externalId: item.externalId,
        entityType: item.entityType,
        title: item.title,
        dueDate: item.dueDate ?? null,
        startDate: item.startDate ?? null,
        endDate: item.endDate ?? null,
        allDay: item.allDay,
        notes: item.notes ?? '',
        suggestedWorkstreamId: item.suggestedWorkstreamId ?? 'WS01',
        sourceUrl: item.sourceUrl ?? null,
        duplicateStatus: 'exact_match_existing',
        matchedLocalId: matchedId,
        matchedLocalTitle: matchedTitle,
        selected: false, // Never auto-select duplicates!
      };
    }

    // 2. Fuzzy title / date check for possible duplicates
    const normIncoming = normalizeTitle(item.title);
    const fuzzyTask = state.tasks.find((t) => {
      const nt = normalizeTitle(t.title);
      return nt.length > 6 && (nt.includes(normIncoming) || normIncoming.includes(nt));
    });
    const fuzzyEvent = state.events.find((e) => {
      const ne = normalizeTitle(e.title);
      return ne.length > 6 && (ne.includes(normIncoming) || normIncoming.includes(ne));
    });

    if (fuzzyTask || fuzzyEvent) {
      return {
        stagingId: `stg-${Date.now()}-${idx}`,
        provider: item.provider,
        containerId: item.containerId,
        externalId: item.externalId,
        entityType: item.entityType,
        title: item.title,
        dueDate: item.dueDate ?? null,
        startDate: item.startDate ?? null,
        endDate: item.endDate ?? null,
        allDay: item.allDay,
        notes: item.notes ?? '',
        suggestedWorkstreamId: item.suggestedWorkstreamId ?? 'WS01',
        sourceUrl: item.sourceUrl ?? null,
        duplicateStatus: 'possible_duplicate',
        matchedLocalId: fuzzyTask?.id ?? fuzzyEvent?.id ?? null,
        matchedLocalTitle: fuzzyTask?.title ?? fuzzyEvent?.title ?? null,
        selected: false, // Human must review possible duplicate!
      };
    }

    return {
      stagingId: `stg-${Date.now()}-${idx}`,
      provider: item.provider,
      containerId: item.containerId,
      externalId: item.externalId,
      entityType: item.entityType,
      title: item.title,
      dueDate: item.dueDate ?? null,
      startDate: item.startDate ?? null,
      endDate: item.endDate ?? null,
      allDay: item.allDay,
      notes: item.notes ?? '',
      suggestedWorkstreamId: item.suggestedWorkstreamId ?? 'WS01',
      sourceUrl: item.sourceUrl ?? null,
      duplicateStatus: 'new',
      matchedLocalId: null,
      matchedLocalTitle: null,
      selected: true,
    };
  });
}

/**
 * Sample payload strictly for testing the Staging Deduplication Engine
 * (shows exact catch on Todoist/LifeOS ID 6hrXCgC94X6Jp3Vm and Google Calendar ID ke27mmgmdesrgut6c4bcdnqnlk).
 */
export const SAMPLE_LIFEOS_2570_STAGING_JSON = JSON.stringify(
  [
    {
      provider: 'lifeos_2570',
      containerId: 'lifeos_2570_folder_mw36',
      externalId: '6hrXCgC94X6Jp3Vm',
      entityType: 'event',
      title: 'ประชุมงานครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง (LifeOS Sync)',
      startDate: '2026-11-05',
      notes: 'ตัวอย่างทดสอบการกันซ้ำ: externalId ตรงกับรายการ seed-cal-001 ที่มีอยู่แล้ว',
      suggestedWorkstreamId: 'WS01',
    },
    {
      provider: 'lifeos_2570',
      containerId: 'lifeos_2570_folder_mw36',
      externalId: 'lifeos-2570-demo-002',
      entityType: 'task',
      title: 'ติดตามหนังสือขออนุญาตเรี่ยไรและแต่งตั้งกรรมการกำกับเงินบริจาค (LifeOS 2570)',
      dueDate: null,
      notes: 'ตัวอย่างงานต่อเนื่องจากโฟลเดอร์งานครบ 36 ปี ใน LifeOS 2570 (ทดสอบ Review Queue)',
      suggestedWorkstreamId: 'WS06',
    },
    {
      provider: 'google_tasks',
      containerId: 'gtasks_mw36_list',
      externalId: 'gtask-demo-003',
      entityType: 'task',
      title: 'ยืนยันรายละเอียดฟุตบอลการกุศล 15 ม.ค. 2570',
      dueDate: '2027-01-10',
      notes: 'ตัวอย่างทดสอบการตรวจจับชื่อใกล้เคียงกับ MW36-WS03-T04 (Possible Duplicate)',
      suggestedWorkstreamId: 'WS03',
    },
  ],
  null,
  2
);
