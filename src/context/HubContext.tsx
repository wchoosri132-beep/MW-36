import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createInitialHubState } from '../data/seedData';
import { evaluateLinePolicyWarnings } from '../services/adapters';
import {
  computeDashboardMetrics,
  type ProjectDashboardMetrics,
  wouldCreateDependencyCycle,
} from '../services/progressEngine';
import {
  clearHubState,
  getFileBlob,
  loadHubState,
  saveFileBlob,
  saveHubState,
} from '../storage/indexedDb';
import type {
  AuditLog,
  CalendarEvent,
  DocumentLink,
  DocumentRecord,
  FundraisingTransaction,
  HubState,
  LineDestination,
  Meeting,
  MeetingDecision,
  NavSection,
  NotificationOutboxItem,
  NotificationRule,
  Person,
  PriorityConfig,
  ProgressSnapshot,
  ReviewQueueItem,
  StagingImportItem,
  Stakeholder,
  Task,
  TaskStatusConfig,
  UserRole,
  VisibilityLevel,
  Workstream,
} from '../types/mw36';

interface RolePermissions {
  canEditTasks: boolean;
  canApproveDirector: boolean;
  canManageStructure: boolean;
  canManageFinance: boolean;
  canApproveFinance: boolean;
  canUploadDocuments: boolean;
  canApproveLinePublic: boolean;
  canSimulateLineSend: boolean;
  canManageIntegrations: boolean;
}

export function getPermissionsForRole(role: UserRole): RolePermissions {
  switch (role) {
    case 'director':
      return {
        canEditTasks: true,
        canApproveDirector: true,
        canManageStructure: true,
        canManageFinance: true,
        canApproveFinance: true,
        canUploadDocuments: true,
        canApproveLinePublic: true,
        canSimulateLineSend: true,
        canManageIntegrations: true,
      };
    case 'admin':
      return {
        canEditTasks: true,
        canApproveDirector: false, // Master Brief 8: Project Admin does not approve on behalf of Director unless authorized
        canManageStructure: true,
        canManageFinance: true,
        canApproveFinance: false,
        canUploadDocuments: true,
        canApproveLinePublic: false,
        canSimulateLineSend: true,
        canManageIntegrations: true,
      };
    case 'team_leader':
      return {
        canEditTasks: true,
        canApproveDirector: false,
        canManageStructure: false,
        canManageFinance: false,
        canApproveFinance: false,
        canUploadDocuments: true,
        canApproveLinePublic: false,
        canSimulateLineSend: false,
        canManageIntegrations: false,
      };
    case 'viewer':
    default:
      return {
        canEditTasks: false,
        canApproveDirector: false,
        canManageStructure: false,
        canManageFinance: false,
        canApproveFinance: false,
        canUploadDocuments: false,
        canApproveLinePublic: false,
        canSimulateLineSend: false,
        canManageIntegrations: false,
      };
  }
}

export const ROLE_LABELS: Record<UserRole, { label: string; actorDefault: string; summary: string }> = {
  director: {
    label: 'Director (ผู้อำนวยการ)',
    actorDefault: 'นพ.วิทิต ชูศรียิ่ง (จำลองสิทธิ์ ผอ.)',
    summary: 'ดูภาพรวม ตัดสินใจ/อนุมัติ กำกับติดตาม อนุมัติสื่อสาร LINE OA และการเงิน',
  },
  admin: {
    label: 'Project Admin (ผู้ดูแลโครงการ)',
    actorDefault: 'เลขานุการโครงการ (จำลองสิทธิ์ Admin)',
    summary: 'จัดการโครงสร้าง งาน ทีม เอกสาร Import/Export และตั้งค่า (ไม่อนุมัติแทน ผอ.)',
  },
  team_leader: {
    label: 'Team Leader / Member (คณะทำงาน)',
    actorDefault: 'หัวหน้ากลุ่มงาน (จำลองสิทธิ์คณะทำงาน)',
    summary: 'อัปเดตงานที่รับผิดชอบ รายงานอุปสรรค และอัปโหลดเอกสารหลักฐาน',
  },
  viewer: {
    label: 'Viewer (ผู้สังเกตการณ์)',
    actorDefault: 'ผู้ดูข้อมูล (จำลองสิทธิ์อ่านอย่างเดียว)',
    summary: 'อ่านข้อมูลตามสิทธิ์ ไม่สามารถแก้ไขหรืออนุมัติรายการได้',
  },
};

interface ToastMessage {
  id: string;
  text: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface HubContextValue {
  state: HubState;
  metrics: ProjectDashboardMetrics;
  permissions: RolePermissions;
  isLoading: boolean;
  storageNotice: string;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  workspaceWorkstreamFilter: string | null;
  setWorkspaceWorkstreamFilter: (wsId: string | null) => void;
  selectedTaskId: string | null;
  openTaskDrawer: (taskId: string) => void;
  closeTaskDrawer: () => void;
  openWeeklyReportModal: () => void;
  weeklyReportOpen: boolean;
  setWeeklyReportOpen: (open: boolean) => void;
  toasts: ToastMessage[];
  notify: (text: string, tone?: ToastMessage['tone']) => void;
  // Role & Project
  switchRole: (role: UserRole) => void;
  updateProjectMeta: (patch: Partial<HubState['project']>) => void;
  // Tasks
  createTask: (input: Partial<Task> & { title: string; workstreamId: string }) => Task;
  updateTask: (taskId: string, patch: Partial<Task>, auditSummary?: string) => void;
  duplicateTask: (taskId: string) => Task | null;
  archiveTask: (taskId: string) => void;
  restoreTask: (taskId: string) => void;
  addTaskComment: (taskId: string, text: string) => void;
  addTaskDependency: (taskId: string, predecessorId: string) => { ok: boolean; error?: string };
  removeTaskDependency: (taskId: string, predecessorId: string) => void;
  // Review Queue
  updateReviewQueueItem: (id: string, patch: Partial<ReviewQueueItem>) => void;
  // Workstreams & Dynamic Config
  createWorkstream: (input: { code: string; name: string; description: string; color: string; weight: number }) => void;
  updateWorkstream: (id: string, patch: Partial<Workstream>) => void;
  reorderWorkstream: (id: string, direction: 'up' | 'down') => void;
  archiveWorkstreamSafe: (id: string, migrateToWorkstreamId: string | null) => void;
  restoreWorkstream: (id: string) => void;
  updateStatusConfig: (id: string, patch: Partial<TaskStatusConfig>) => void;
  updatePriorityConfig: (id: string, patch: Partial<PriorityConfig>) => void;
  addDocumentCategory: (name: string) => void;
  // Team & Stakeholders
  addPerson: (input: { name: string; title: string; role: string; teamId: string | null; contactInfo: string }) => void;
  updatePerson: (id: string, patch: Partial<Person>) => void;
  addStakeholder: (input: Partial<Stakeholder> & { name: string; category: string }) => void;
  updateStakeholder: (id: string, patch: Partial<Stakeholder>) => void;
  addStakeholderLog: (stakeholderId: string, entry: { date: string; summary: string; outcome: string; nextContactDate: string | null }) => void;
  // Calendar & Meetings
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => void;
  addManualCalendarEvent: (input: Partial<CalendarEvent> & { title: string; start: string; end: string }) => void;
  addMeeting: (input: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>) => void;
  addMeetingDecision: (meetingId: string, decision: Omit<MeetingDecision, 'id'>, createTaskToo?: { workstreamId: string; title: string }) => void;
  updateMeetingDecision: (meetingId: string, decisionId: string, patch: Partial<MeetingDecision>) => void;
  // Documents
  uploadDocumentFiles: (files: File[], meta: { categoryId: string; visibility: VisibilityLevel; version: string; notes: string; linkedEntity?: { entityType: DocumentLink['entityType']; entityId: string } }) => Promise<DocumentRecord[]>;
  addExternalDocumentLink: (input: { title: string; categoryId: string; externalUrl: string; visibility: VisibilityLevel; version: string; notes: string }) => DocumentRecord;
  updateDocument: (id: string, patch: Partial<DocumentRecord>) => void;
  archiveDocument: (id: string) => void;
  restoreDocument: (id: string) => void;
  linkDocument: (documentId: string, entityType: DocumentLink['entityType'], entityId: string) => void;
  unlinkDocument: (linkId: string) => void;
  getDocumentBlobUrl: (storageKey: string) => Promise<string | null>;
  // Finance
  addTransaction: (input: Omit<FundraisingTransaction, 'id' | 'createdAt' | 'updatedAt' | 'recordedBy' | 'approvedBy' | 'approvedAt'>) => void;
  updateTransactionStatus: (id: string, verificationStatus: FundraisingTransaction['verificationStatus'], reconciled?: boolean) => void;
  // LINE & Automation
  addLineDestination: (input: Omit<LineDestination, 'id'>) => void;
  updateLineDestination: (id: string, patch: Partial<LineDestination>) => void;
  createOutboxDraft: (input: { destinationId: string; recordType: NotificationOutboxItem['recordType']; recordId: string | null; messagePreview: string; ruleId?: string | null }) => NotificationOutboxItem;
  approveOutboxItem: (id: string, approve: boolean) => void;
  simulateSendOutboxItem: (id: string) => void;
  toggleAutomationGlobal: (enabled: boolean) => void;
  updateNotificationRule: (id: string, patch: Partial<NotificationRule>) => void;
  // Staging Import & Snapshots & Backup
  commitStagingItems: (items: StagingImportItem[]) => { importedTasks: number; importedEvents: number; skipped: number };
  recordProgressSnapshot: (note: string) => ProgressSnapshot;
  exportFullJsonBackup: () => string;
  importFullJsonBackup: (jsonText: string) => { ok: boolean; error?: string };
  resetToSeedData: () => Promise<void>;
}

const HubContext = createContext<HubContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export const HubProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<HubState>(() => createInitialHubState());
  const [isLoading, setIsLoading] = useState(true);
  const [storageNotice, setStorageNotice] = useState(
    'Phase 1 Local Persistent Mode (IndexedDB ในเบราว์เซอร์เครื่องนี้ — ยังไม่เชื่อมต่อฐานข้อมูลกลาง/Google APIs/LINE จริง)'
  );
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [workspaceWorkstreamFilter, setWorkspaceWorkstreamFilter] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const hydratedRef = useRef(false);

  const notify = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    const id = uid('toast');
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  useEffect(() => {
    let mounted = true;
    loadHubState()
      .then((saved) => {
        if (!mounted) return;
        if (saved && saved.schemaVersion === '1.0' && Array.isArray(saved.tasks)) {
          setState(saved);
        } else {
          const initial = createInitialHubState();
          setState(initial);
          saveHubState(initial).catch(() => {
            setStorageNotice('หมายเหตุ: ไม่สามารถบันทึก IndexedDB ได้ในโหมดนี้ (ข้อมูลจะอยู่ในหน่วยความจำชั่วคราว)');
          });
        }
      })
      .catch(() => {
        if (!mounted) return;
        setStorageNotice('หมายเหตุ: ไม่สามารถเข้าถึง IndexedDB ได้ ระบบทำงานในหน่วยความจำชั่วคราว');
      })
      .finally(() => {
        if (mounted) {
          hydratedRef.current = true;
          setIsLoading(false);
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  // Persist every state change after hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    saveHubState(state).catch(() => {
      // ignore quota/private-mode errors gracefully
    });
  }, [state]);

  const mutateWithAudit = useCallback(
    (
      updater: (prev: HubState) => HubState,
      audit: { action: string; entityType: string; entityId: string; summary: string }
    ) => {
      setState((prev) => {
        const next = updater(prev);
        const logEntry: AuditLog = {
          id: uid('audit'),
          actorName: prev.activeActorName,
          actorRole: prev.activeRole,
          action: audit.action,
          entityType: audit.entityType,
          entityId: audit.entityId,
          timestamp: new Date().toISOString(),
          summary: audit.summary,
        };
        return {
          ...next,
          auditLogs: [logEntry, ...next.auditLogs].slice(0, 500),
        };
      });
    },
    []
  );

  const metrics = useMemo(() => computeDashboardMetrics(state), [state]);
  const permissions = useMemo(() => getPermissionsForRole(state.activeRole), [state.activeRole]);

  const switchRole = useCallback(
    (role: UserRole) => {
      const meta = ROLE_LABELS[role];
      mutateWithAudit(
        (prev) => ({
          ...prev,
          activeRole: role,
          activeActorName: meta.actorDefault,
        }),
        {
          action: 'ROLE_DEMO_SWITCH',
          entityType: 'session',
          entityId: role,
          summary: `สลับโหมดจำลองสิทธิ์เป็น ${meta.label}`,
        }
      );
      notify(`สลับโหมดจำลองสิทธิ์เป็น ${meta.label}`, 'info');
    },
    [mutateWithAudit, notify]
  );

  const updateProjectMeta = useCallback(
    (patch: Partial<HubState['project']>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          project: { ...prev.project, ...patch, updatedAt: new Date().toISOString() },
        }),
        {
          action: 'UPDATE_PROJECT',
          entityType: 'project',
          entityId: 'MW36',
          summary: 'อัปเดตข้อมูลหลักของโครงการ MW36',
        }
      );
      notify('บันทึกการตั้งค่าโครงการเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const createTask = useCallback(
    (input: Partial<Task> & { title: string; workstreamId: string }): Task => {
      const now = new Date().toISOString();
      const ws = state.workstreams.find((w) => w.id === input.workstreamId);
      const countInWs = state.tasks.filter((t) => t.workstreamId === input.workstreamId).length + 1;
      const newId = input.id ?? `MW36-${ws?.code ?? 'WS'}-T${String(countInWs).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`;
      const newTask: Task = {
        id: newId,
        projectId: 'MW36',
        workstreamId: input.workstreamId,
        parentTaskId: input.parentTaskId ?? null,
        title: input.title.trim(),
        description: input.description ?? '',
        objective: input.objective ?? '',
        deliverable: input.deliverable ?? '',
        statusId: input.statusId ?? 'status-todo',
        priorityId: input.priorityId ?? 'prio-medium',
        startDate: input.startDate ?? null,
        dueDate: input.dueDate ?? null,
        completedAt: null,
        progressMode: input.progressMode ?? 'manual',
        manualProgress: input.manualProgress ?? null,
        weight: input.weight ?? 1,
        ownerIds: input.ownerIds ?? [],
        suggestedRole: input.suggestedRole ?? '',
        needsDirectorDecision: input.needsDirectorDecision ?? false,
        directorDecisionNote: input.directorDecisionNote ?? '',
        nextAction: input.nextAction ?? '',
        blocker: input.blocker ?? '',
        budgetEstimate: input.budgetEstimate ?? null,
        notes: input.notes ?? '',
        checklist: input.checklist ?? [],
        dependencyIds: input.dependencyIds ?? [],
        comments: [],
        recordType: input.recordType ?? 'confirmed_task',
        evidenceStatus: input.evidenceStatus ?? 'verified',
        sourceIds: input.sourceIds ?? [],
        sourceType: input.sourceType ?? 'manual',
        externalId: input.externalId ?? null,
        externalContainerId: input.externalContainerId ?? null,
        sourceUrl: input.sourceUrl ?? null,
        visibility: input.visibility ?? 'internal',
        verifiedAt: now,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      };

      mutateWithAudit(
        (prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }),
        {
          action: 'CREATE_TASK',
          entityType: 'task',
          entityId: newTask.id,
          summary: `สร้างรายการงานใหม่ "${newTask.title}" ในกลุ่ม ${input.workstreamId}`,
        }
      );
      notify(`สร้างรายการงาน "${newTask.title}" แล้ว`, 'success');
      return newTask;
    },
    [mutateWithAudit, notify, state.tasks, state.workstreams]
  );

  const updateTask = useCallback(
    (taskId: string, patch: Partial<Task>, auditSummary?: string) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => {
            if (t.id !== taskId) return t;
            const nextStatus = patch.statusId
              ? prev.statuses.find((s) => s.id === patch.statusId)
              : prev.statuses.find((s) => s.id === t.statusId);
            const completedAt =
              nextStatus?.semanticState === 'done'
                ? t.completedAt ?? now
                : patch.statusId
                ? null
                : t.completedAt;
            return {
              ...t,
              ...patch,
              completedAt,
              verifiedAt:
                nextStatus && nextStatus.semanticState !== 'unverified'
                  ? t.verifiedAt ?? now
                  : t.verifiedAt,
              updatedAt: now,
            };
          }),
        }),
        {
          action: 'UPDATE_TASK',
          entityType: 'task',
          entityId: taskId,
          summary: auditSummary ?? `อัปเดตข้อมูลงาน ${taskId}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const duplicateTask = useCallback(
    (taskId: string): Task | null => {
      const src = state.tasks.find((t) => t.id === taskId);
      if (!src) return null;
      return createTask({
        ...src,
        id: undefined,
        title: `${src.title} (สำเนา)`,
        completedAt: null,
        externalId: null,
        comments: [],
        checklist: src.checklist.map((c) => ({ ...c, id: uid('chk'), done: false, completedAt: null })),
      });
    },
    [createTask, state.tasks]
  );

  const archiveTask = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      const target = state.tasks.find((t) => t.id === taskId);
      mutateWithAudit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, archivedAt: now, updatedAt: now } : t)),
        }),
        {
          action: 'ARCHIVE_TASK',
          entityType: 'task',
          entityId: taskId,
          summary: `เก็บถาวรรายการงาน "${target?.title ?? taskId}" (สามารถกู้คืนได้ในหน้าตั้งค่า)`,
        }
      );
      if (selectedTaskId === taskId) setSelectedTaskId(null);
      notify('เก็บถาวรรายการงานแล้ว (กู้คืนได้ที่หน้าตั้งค่า)', 'info');
    },
    [mutateWithAudit, notify, selectedTaskId, state.tasks]
  );

  const restoreTask = useCallback(
    (taskId: string) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, archivedAt: null, updatedAt: now } : t)),
        }),
        {
          action: 'RESTORE_TASK',
          entityType: 'task',
          entityId: taskId,
          summary: `กู้คืนรายการงาน ${taskId}`,
        }
      );
      notify('กู้คืนรายการงานเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const addTaskComment = useCallback(
    (taskId: string, text: string) => {
      if (!text.trim()) return;
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) =>
            t.id === taskId
              ? {
                  ...t,
                  comments: [
                    ...t.comments,
                    {
                      id: uid('cmt'),
                      authorName: prev.activeActorName,
                      authorRole: prev.activeRole,
                      text: text.trim(),
                      createdAt: now,
                    },
                  ],
                  updatedAt: now,
                }
              : t
          ),
        }),
        {
          action: 'ADD_COMMENT',
          entityType: 'task',
          entityId: taskId,
          summary: `เพิ่มความเห็นในงาน ${taskId}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const addTaskDependency = useCallback(
    (taskId: string, predecessorId: string): { ok: boolean; error?: string } => {
      if (wouldCreateDependencyCycle(taskId, predecessorId, state.tasks)) {
        return { ok: false, error: 'ไม่สามารถเชื่อม Dependency นี้ได้ เนื่องจากจะเกิดวงรอบ (Cycle)' };
      }
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target || target.dependencyIds.includes(predecessorId)) {
        return { ok: false, error: 'รายการนี้ถูกเชื่อมไว้แล้ว' };
      }
      updateTask(
        taskId,
        { dependencyIds: [...target.dependencyIds, predecessorId] },
        `เพิ่ม Dependency: ${predecessorId} → ${taskId}`
      );
      return { ok: true };
    },
    [state.tasks, updateTask]
  );

  const removeTaskDependency = useCallback(
    (taskId: string, predecessorId: string) => {
      const target = state.tasks.find((t) => t.id === taskId);
      if (!target) return;
      updateTask(
        taskId,
        { dependencyIds: target.dependencyIds.filter((d) => d !== predecessorId) },
        `ลบ Dependency: ${predecessorId} ออกจาก ${taskId}`
      );
    },
    [state.tasks, updateTask]
  );

  const updateReviewQueueItem = useCallback(
    (id: string, patch: Partial<ReviewQueueItem>) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          reviewQueue: prev.reviewQueue.map((q) =>
            q.id === id
              ? {
                  ...q,
                  ...patch,
                  resolvedBy: patch.state === 'resolved' ? prev.activeActorName : q.resolvedBy,
                  resolvedAt: patch.state === 'resolved' ? now : q.resolvedAt,
                }
              : q
          ),
        }),
        {
          action: 'UPDATE_REVIEW_QUEUE',
          entityType: 'review_queue',
          entityId: id,
          summary: `อัปเดตสถานะรายการรอตัดสินใจ ${id} → ${patch.state ?? 'updated'}`,
        }
      );
      notify(`อัปเดตรายการ ${id} แล้ว`, 'success');
    },
    [mutateWithAudit, notify]
  );

  // Workstreams
  const createWorkstream = useCallback(
    (input: { code: string; name: string; description: string; color: string; weight: number }) => {
      const now = new Date().toISOString();
      const maxOrder = Math.max(0, ...state.workstreams.map((w) => w.order));
      const cleanCode = input.code.trim().toUpperCase() || `WS${String(maxOrder + 1).padStart(2, '0')}`;
      const newWs: Workstream = {
        id: cleanCode + '-' + Math.random().toString(36).slice(2, 5).toUpperCase(),
        code: cleanCode,
        name: input.name.trim(),
        description: input.description.trim(),
        color: input.color,
        order: maxOrder + 1,
        weight: input.weight > 0 ? input.weight : 1,
        active: true,
        archivedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, workstreams: [...prev.workstreams, newWs] }),
        {
          action: 'CREATE_WORKSTREAM',
          entityType: 'workstream',
          entityId: newWs.id,
          summary: `เพิ่มกลุ่มงานใหม่ ${newWs.code}: ${newWs.name}`,
        }
      );
      notify(`เพิ่มกลุ่มงาน "${newWs.name}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify, state.workstreams]
  );

  const updateWorkstream = useCallback(
    (id: string, patch: Partial<Workstream>) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          workstreams: prev.workstreams.map((w) => (w.id === id ? { ...w, ...patch, updatedAt: now } : w)),
        }),
        {
          action: 'UPDATE_WORKSTREAM',
          entityType: 'workstream',
          entityId: id,
          summary: `แก้ไขกลุ่มงาน ${id} (${patch.name ?? 'ปรับคุณสมบัติ'})`,
        }
      );
      notify('อัปเดตกลุ่มงานเรียบร้อยแล้ว (งานที่อ้างอิง ID เดิมไม่สูญหาย)', 'success');
    },
    [mutateWithAudit, notify]
  );

  const reorderWorkstream = useCallback(
    (id: string, direction: 'up' | 'down') => {
      mutateWithAudit(
        (prev) => {
          const ordered = [...prev.workstreams]
            .filter((w) => !w.archivedAt)
            .sort((a, b) => a.order - b.order);
          const idx = ordered.findIndex((w) => w.id === id);
          if (idx === -1) return prev;
          const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (swapIdx < 0 || swapIdx >= ordered.length) return prev;
          const a = ordered[idx];
          const b = ordered[swapIdx];
          return {
            ...prev,
            workstreams: prev.workstreams.map((w) => {
              if (w.id === a.id) return { ...w, order: b.order, updatedAt: new Date().toISOString() };
              if (w.id === b.id) return { ...w, order: a.order, updatedAt: new Date().toISOString() };
              return w;
            }),
          };
        },
        {
          action: 'REORDER_WORKSTREAM',
          entityType: 'workstream',
          entityId: id,
          summary: `จัดลำดับกลุ่มงาน ${id} (${direction === 'up' ? 'เลื่อนขึ้น' : 'เลื่อนลง'})`,
        }
      );
    },
    [mutateWithAudit]
  );

  const archiveWorkstreamSafe = useCallback(
    (id: string, migrateToWorkstreamId: string | null) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          workstreams: prev.workstreams.map((w) =>
            w.id === id ? { ...w, active: false, archivedAt: now, updatedAt: now } : w
          ),
          tasks: migrateToWorkstreamId
            ? prev.tasks.map((t) =>
                t.workstreamId === id ? { ...t, workstreamId: migrateToWorkstreamId, updatedAt: now } : t
              )
            : prev.tasks,
        }),
        {
          action: 'ARCHIVE_WORKSTREAM',
          entityType: 'workstream',
          entityId: id,
          summary: migrateToWorkstreamId
            ? `เก็บถาวรกลุ่มงาน ${id} และย้ายงานทั้งหมดไปยัง ${migrateToWorkstreamId}`
            : `เก็บถาวรกลุ่มงาน ${id} (คงการอ้างอิงเดิมแบบ archived ไม่ทำให้เกิด orphan)`,
        }
      );
      notify('เก็บถาวรกลุ่มงานเรียบร้อยแล้ว', 'info');
    },
    [mutateWithAudit, notify]
  );

  const restoreWorkstream = useCallback(
    (id: string) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          workstreams: prev.workstreams.map((w) =>
            w.id === id ? { ...w, active: true, archivedAt: null, updatedAt: now } : w
          ),
        }),
        {
          action: 'RESTORE_WORKSTREAM',
          entityType: 'workstream',
          entityId: id,
          summary: `กู้คืนกลุ่มงาน ${id}`,
        }
      );
      notify('กู้คืนกลุ่มงานเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const updateStatusConfig = useCallback(
    (id: string, patch: Partial<TaskStatusConfig>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          statuses: prev.statuses.map((s) => (s.id === id ? { ...s, ...patch } : s)),
        }),
        {
          action: 'UPDATE_STATUS_CONFIG',
          entityType: 'status',
          entityId: id,
          summary: `แก้ไขชื่อ/สีสถานะ ${id} (${patch.label ?? ''})`,
        }
      );
      notify('บันทึกสถานะเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const updatePriorityConfig = useCallback(
    (id: string, patch: Partial<PriorityConfig>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          priorities: prev.priorities.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        }),
        {
          action: 'UPDATE_PRIORITY_CONFIG',
          entityType: 'priority',
          entityId: id,
          summary: `แก้ไขระดับความสำคัญ ${id}`,
        }
      );
      notify('บันทึกระดับความสำคัญแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const addDocumentCategory = useCallback(
    (name: string) => {
      if (!name.trim()) return;
      const newCat = {
        id: uid('doccat'),
        name: name.trim(),
        order: state.documentCategories.length + 1,
        active: true,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, documentCategories: [...prev.documentCategories, newCat] }),
        {
          action: 'CREATE_DOC_CATEGORY',
          entityType: 'document_category',
          entityId: newCat.id,
          summary: `เพิ่มหมวดเอกสาร "${newCat.name}"`,
        }
      );
      notify(`เพิ่มหมวดเอกสาร "${newCat.name}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify, state.documentCategories.length]
  );

  // Team & Stakeholders
  const addPerson = useCallback(
    (input: { name: string; title: string; role: string; teamId: string | null; contactInfo: string }) => {
      const now = new Date().toISOString();
      const p: Person = {
        id: uid('person'),
        name: input.name.trim(),
        title: input.title.trim(),
        role: input.role.trim(),
        teamId: input.teamId,
        contactInfo: input.contactInfo.trim(),
        active: true,
        createdAt: now,
        updatedAt: now,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, people: [...prev.people, p] }),
        {
          action: 'ADD_PERSON',
          entityType: 'person',
          entityId: p.id,
          summary: `เพิ่มรายชื่อคณะทำงาน "${p.name}"`,
        }
      );
      notify(`เพิ่ม "${p.name}" ในรายชื่อคณะทำงานแล้ว`, 'success');
    },
    [mutateWithAudit, notify]
  );

  const updatePerson = useCallback(
    (id: string, patch: Partial<Person>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          people: prev.people.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
        }),
        {
          action: 'UPDATE_PERSON',
          entityType: 'person',
          entityId: id,
          summary: `อัปเดตข้อมูลบุคลากร ${id}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const addStakeholder = useCallback(
    (input: Partial<Stakeholder> & { name: string; category: string }) => {
      const now = new Date().toISOString();
      const s: Stakeholder = {
        id: uid('P'),
        name: input.name.trim(),
        category: input.category,
        contactStatus: input.contactStatus ?? 'proposed',
        confirmed: input.confirmed ?? null,
        coordinatorId: input.coordinatorId ?? null,
        contactDetail: input.contactDetail ?? '',
        notes: input.notes ?? '',
        nextContactDate: input.nextContactDate ?? null,
        linkedTaskId: input.linkedTaskId ?? null,
        sourceIds: [],
        visibility: 'internal',
        logs: [],
        updatedAt: now,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, stakeholders: [...prev.stakeholders, s] }),
        {
          action: 'ADD_STAKEHOLDER',
          entityType: 'stakeholder',
          entityId: s.id,
          summary: `เพิ่มภาคีเครือข่าย "${s.name}"`,
        }
      );
      notify(`เพิ่มภาคี "${s.name}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify]
  );

  const updateStakeholder = useCallback(
    (id: string, patch: Partial<Stakeholder>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          stakeholders: prev.stakeholders.map((s) =>
            s.id === id ? { ...s, ...patch, updatedAt: new Date().toISOString() } : s
          ),
        }),
        {
          action: 'UPDATE_STAKEHOLDER',
          entityType: 'stakeholder',
          entityId: id,
          summary: `อัปเดตสถานะภาคีเครือข่าย ${id}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const addStakeholderLog = useCallback(
    (stakeholderId: string, entry: { date: string; summary: string; outcome: string; nextContactDate: string | null }) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          stakeholders: prev.stakeholders.map((s) =>
            s.id === stakeholderId
              ? {
                  ...s,
                  nextContactDate: entry.nextContactDate ?? s.nextContactDate,
                  logs: [
                    {
                      id: uid('clog'),
                      stakeholderId,
                      date: entry.date,
                      summary: entry.summary,
                      outcome: entry.outcome,
                      nextContactDate: entry.nextContactDate,
                      recordedBy: prev.activeActorName,
                    },
                    ...s.logs,
                  ],
                  updatedAt: new Date().toISOString(),
                }
              : s
          ),
        }),
        {
          action: 'ADD_CONTACT_LOG',
          entityType: 'stakeholder',
          entityId: stakeholderId,
          summary: `บันทึกการประสานงานภาคี ${stakeholderId}`,
        }
      );
      notify('บันทึกประวัติการประสานงานแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  // Calendar & Meetings
  const updateCalendarEvent = useCallback(
    (id: string, patch: Partial<CalendarEvent>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          events: prev.events.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
        }),
        {
          action: 'UPDATE_CALENDAR_EVENT',
          entityType: 'event',
          entityId: id,
          summary: `อัปเดตข้อมูลกำหนดการ ${id}`,
        }
      );
      notify('อัปเดตกำหนดการแล้ว (ไม่กระทบ Google Calendar ต้นฉบับ)', 'success');
    },
    [mutateWithAudit, notify]
  );

  const addManualCalendarEvent = useCallback(
    (input: Partial<CalendarEvent> & { title: string; start: string; end: string }) => {
      const ev: CalendarEvent = {
        id: uid('ev'),
        title: input.title.trim(),
        start: input.start,
        end: input.end,
        allDay: input.allDay ?? true,
        timezone: 'Asia/Bangkok',
        location: input.location ?? 'โรงพยาบาลแม่วาง',
        sourceType: 'manual',
        sourceCalendarId: null,
        sourceCalendarName: 'เพิ่มใน MW 36 Project Hub',
        externalId: null,
        sourceUrl: null,
        calendarStatus: 'confirmed',
        verificationStatus: 'calendar_schedule_only',
        completionStatus: 'unverified',
        linkedTaskId: input.linkedTaskId ?? null,
        suggestedWorkstreamCodes: input.suggestedWorkstreamCodes ?? ['WS01'],
        notes: input.notes ?? '',
      };
      mutateWithAudit(
        (prev) => ({ ...prev, events: [...prev.events, ev] }),
        {
          action: 'ADD_EVENT',
          entityType: 'event',
          entityId: ev.id,
          summary: `เพิ่มกำหนดการ "${ev.title}" ใน Project Hub`,
        }
      );
      notify(`เพิ่มกำหนดการ "${ev.title}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify]
  );

  const addMeeting = useCallback(
    (input: Omit<Meeting, 'id' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const mt: Meeting = {
        ...input,
        id: `MT${String(state.meetings.length + 1).padStart(2, '0')}`,
        createdAt: now,
        updatedAt: now,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, meetings: [mt, ...prev.meetings] }),
        {
          action: 'CREATE_MEETING',
          entityType: 'meeting',
          entityId: mt.id,
          summary: `บันทึกการประชุม "${mt.title}" วันที่ ${mt.date}`,
        }
      );
      notify(`บันทึกการประชุม "${mt.title}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify, state.meetings.length]
  );

  const addMeetingDecision = useCallback(
    (
      meetingId: string,
      decision: Omit<MeetingDecision, 'id'>,
      createTaskToo?: { workstreamId: string; title: string }
    ) => {
      let linkedTaskId = decision.actionTaskId;
      if (createTaskToo && createTaskToo.title.trim()) {
        const created = createTask({
          title: createTaskToo.title,
          workstreamId: createTaskToo.workstreamId,
          recordType: 'meeting_action',
          evidenceStatus: 'documented',
          sourceType: 'meeting_action',
          statusId: 'status-todo',
          manualProgress: 0,
        });
        linkedTaskId = created.id;
      }
      const newDec: MeetingDecision = {
        ...decision,
        id: uid('D'),
        actionTaskId: linkedTaskId,
      };
      mutateWithAudit(
        (prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) =>
            m.id === meetingId
              ? { ...m, decisions: [...m.decisions, newDec], updatedAt: new Date().toISOString() }
              : m
          ),
        }),
        {
          action: 'ADD_MEETING_DECISION',
          entityType: 'meeting',
          entityId: meetingId,
          summary: `บันทึกมติประชุมใหม่ใน ${meetingId}${linkedTaskId ? ` เชื่อมงาน ${linkedTaskId}` : ''}`,
        }
      );
      notify('บันทึกมติประชุมเรียบร้อยแล้ว', 'success');
    },
    [createTask, mutateWithAudit, notify]
  );

  const updateMeetingDecision = useCallback(
    (meetingId: string, decisionId: string, patch: Partial<MeetingDecision>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          meetings: prev.meetings.map((m) =>
            m.id === meetingId
              ? {
                  ...m,
                  decisions: m.decisions.map((d) => (d.id === decisionId ? { ...d, ...patch } : d)),
                  updatedAt: new Date().toISOString(),
                }
              : m
          ),
        }),
        {
          action: 'UPDATE_DECISION',
          entityType: 'decision',
          entityId: decisionId,
          summary: `อัปเดตสถานะมติ ${decisionId}`,
        }
      );
    },
    [mutateWithAudit]
  );

  // Documents
  const uploadDocumentFiles = useCallback(
    async (
      files: File[],
      meta: {
        categoryId: string;
        visibility: VisibilityLevel;
        version: string;
        notes: string;
        linkedEntity?: { entityType: DocumentLink['entityType']; entityId: string };
      }
    ): Promise<DocumentRecord[]> => {
      const MAX_BYTES = 25 * 1024 * 1024; // 25 MB per file in browser IndexedDB sandbox
      const created: DocumentRecord[] = [];
      const newLinks: DocumentLink[] = [];
      const now = new Date().toISOString();

      for (const file of files) {
        if (file.size > MAX_BYTES) {
          notify(`ไฟล์ "${file.name}" มีขนาดเกิน 25 MB ในโหมดต้นแบบ`, 'error');
          continue;
        }
        const blobKey = uid('blob');
        await saveFileBlob(blobKey, file, file.name, file.type || 'application/octet-stream');

        const existingSameName = state.documents.filter(
          (d) => !d.archivedAt && d.originalName.toLowerCase() === file.name.toLowerCase()
        );
        const computedVersion =
          meta.version.trim() ||
          (existingSameName.length > 0 ? `v${existingSameName.length + 1}.0` : 'v1.0');

        const doc: DocumentRecord = {
          id: uid('doc'),
          title: file.name.replace(/\.[^/.]+$/, ''),
          categoryId: meta.categoryId,
          storageProvider: 'indexeddb_blob',
          storageKey: blobKey,
          originalName: file.name,
          mime: file.type || 'application/octet-stream',
          size: file.size,
          version: computedVersion,
          visibility: meta.visibility,
          approvedForPublic: meta.visibility === 'approved_public',
          uploadedBy: state.activeActorName,
          uploadedAt: now,
          externalUrl: null,
          notes: meta.notes,
          archivedAt: null,
        };
        created.push(doc);

        if (meta.linkedEntity) {
          newLinks.push({
            id: uid('dlink'),
            documentId: doc.id,
            entityType: meta.linkedEntity.entityType,
            entityId: meta.linkedEntity.entityId,
            createdAt: now,
          });
        }
      }

      if (created.length > 0) {
        mutateWithAudit(
          (prev) => ({
            ...prev,
            documents: [...created, ...prev.documents],
            documentLinks: [...newLinks, ...prev.documentLinks],
          }),
          {
            action: 'UPLOAD_DOCUMENTS',
            entityType: 'document',
            entityId: created.map((c) => c.id).join(','),
            summary: `อัปโหลดเอกสาร ${created.length} ไฟล์ (${created.map((c) => c.originalName).join(', ')}) ลง IndexedDB`,
          }
        );
        notify(`อัปโหลดเอกสาร ${created.length} ไฟล์สำเร็จ`, 'success');
      }
      return created;
    },
    [mutateWithAudit, notify, state.activeActorName, state.documents]
  );

  const addExternalDocumentLink = useCallback(
    (input: {
      title: string;
      categoryId: string;
      externalUrl: string;
      visibility: VisibilityLevel;
      version: string;
      notes: string;
    }): DocumentRecord => {
      const now = new Date().toISOString();
      const doc: DocumentRecord = {
        id: uid('doc'),
        title: input.title.trim(),
        categoryId: input.categoryId,
        storageProvider: 'external_url',
        storageKey: null,
        originalName: input.externalUrl,
        mime: 'text/uri-list',
        size: 0,
        version: input.version.trim() || 'Link',
        visibility: input.visibility,
        approvedForPublic: input.visibility === 'approved_public',
        uploadedBy: state.activeActorName,
        uploadedAt: now,
        externalUrl: input.externalUrl.trim(),
        notes: input.notes,
        archivedAt: null,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, documents: [doc, ...prev.documents] }),
        {
          action: 'ADD_EXTERNAL_DOC',
          entityType: 'document',
          entityId: doc.id,
          summary: `เพิ่มลิงก์เอกสารภายนอก "${doc.title}"`,
        }
      );
      notify(`เพิ่มลิงก์เอกสาร "${doc.title}" แล้ว`, 'success');
      return doc;
    },
    [mutateWithAudit, notify, state.activeActorName]
  );

  const updateDocument = useCallback(
    (id: string, patch: Partial<DocumentRecord>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          documents: prev.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        }),
        {
          action: 'UPDATE_DOCUMENT',
          entityType: 'document',
          entityId: id,
          summary: `อัปเดตข้อมูลเอกสาร ${id}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const archiveDocument = useCallback(
    (id: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          documents: prev.documents.map((d) =>
            d.id === id ? { ...d, archivedAt: new Date().toISOString() } : d
          ),
        }),
        {
          action: 'ARCHIVE_DOCUMENT',
          entityType: 'document',
          entityId: id,
          summary: `เก็บถาวรเอกสาร ${id}`,
        }
      );
      notify('เก็บถาวรเอกสารแล้ว', 'info');
    },
    [mutateWithAudit, notify]
  );

  const restoreDocument = useCallback(
    (id: string) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          documents: prev.documents.map((d) => (d.id === id ? { ...d, archivedAt: null } : d)),
        }),
        {
          action: 'RESTORE_DOCUMENT',
          entityType: 'document',
          entityId: id,
          summary: `กู้คืนเอกสาร ${id}`,
        }
      );
      notify('กู้คืนเอกสารเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  const linkDocument = useCallback(
    (documentId: string, entityType: DocumentLink['entityType'], entityId: string) => {
      const exists = state.documentLinks.some(
        (l) => l.documentId === documentId && l.entityType === entityType && l.entityId === entityId
      );
      if (exists) {
        notify('เอกสารถูกเชื่อมโยงกับรายการนี้ไว้แล้ว', 'info');
        return;
      }
      const link: DocumentLink = {
        id: uid('dlink'),
        documentId,
        entityType,
        entityId,
        createdAt: new Date().toISOString(),
      };
      mutateWithAudit(
        (prev) => ({ ...prev, documentLinks: [link, ...prev.documentLinks] }),
        {
          action: 'LINK_DOCUMENT',
          entityType,
          entityId,
          summary: `เชื่อมโยงเอกสาร ${documentId} เข้ากับ ${entityType}:${entityId}`,
        }
      );
      notify('เชื่อมโยงเอกสารเรียบร้อยแล้ว', 'success');
    },
    [mutateWithAudit, notify, state.documentLinks]
  );

  const unlinkDocument = useCallback(
    (linkId: string) => {
      mutateWithAudit(
        (prev) => ({ ...prev, documentLinks: prev.documentLinks.filter((l) => l.id !== linkId) }),
        {
          action: 'UNLINK_DOCUMENT',
          entityType: 'document_link',
          entityId: linkId,
          summary: `ยกเลิกการเชื่อมโยงเอกสาร ${linkId}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const getDocumentBlobUrl = useCallback(async (storageKey: string): Promise<string | null> => {
    const rec = await getFileBlob(storageKey);
    if (!rec) return null;
    return URL.createObjectURL(rec.blob);
  }, []);

  // Finance
  const addTransaction = useCallback(
    (
      input: Omit<
        FundraisingTransaction,
        'id' | 'createdAt' | 'updatedAt' | 'recordedBy' | 'approvedBy' | 'approvedAt'
      >
    ) => {
      const now = new Date().toISOString();
      const tx: FundraisingTransaction = {
        ...input,
        id: uid('tx'),
        recordedBy: state.activeActorName,
        approvedBy: input.verificationStatus === 'approved' ? state.activeActorName : null,
        approvedAt: input.verificationStatus === 'approved' ? now : null,
        createdAt: now,
        updatedAt: now,
      };
      mutateWithAudit(
        (prev) => ({ ...prev, transactions: [tx, ...prev.transactions] }),
        {
          action: 'ADD_FINANCE_TX',
          entityType: 'transaction',
          entityId: tx.id,
          summary: `บันทึกรายการการเงิน (${tx.type}) ${tx.amountTHB.toLocaleString('th-TH')} บาท สถานะ ${tx.verificationStatus}`,
        }
      );
      notify('บันทึกรายการการเงินแล้ว', 'success');
    },
    [mutateWithAudit, notify, state.activeActorName]
  );

  const updateTransactionStatus = useCallback(
    (id: string, verificationStatus: FundraisingTransaction['verificationStatus'], reconciled?: boolean) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          transactions: prev.transactions.map((tx) =>
            tx.id === id
              ? {
                  ...tx,
                  verificationStatus,
                  reconciled: reconciled !== undefined ? reconciled : tx.reconciled,
                  approvedBy: verificationStatus === 'approved' ? prev.activeActorName : tx.approvedBy,
                  approvedAt: verificationStatus === 'approved' ? now : tx.approvedAt,
                  updatedAt: now,
                }
              : tx
          ),
        }),
        {
          action: 'UPDATE_FINANCE_TX',
          entityType: 'transaction',
          entityId: id,
          summary: `เปลี่ยนสถานะรายการการเงิน ${id} → ${verificationStatus}`,
        }
      );
      notify('อัปเดตสถานะการตรวจสอบการเงินแล้ว', 'success');
    },
    [mutateWithAudit, notify]
  );

  // LINE & Automation
  const addLineDestination = useCallback(
    (input: Omit<LineDestination, 'id'>) => {
      const dest: LineDestination = { ...input, id: uid('line-dest') };
      mutateWithAudit(
        (prev) => ({ ...prev, lineDestinations: [...prev.lineDestinations, dest] }),
        {
          action: 'ADD_LINE_DESTINATION',
          entityType: 'line_destination',
          entityId: dest.id,
          summary: `เพิ่มปลายทาง LINE "${dest.displayName}"`,
        }
      );
      notify(`เพิ่มปลายทาง "${dest.displayName}" แล้ว`, 'success');
    },
    [mutateWithAudit, notify]
  );

  const updateLineDestination = useCallback(
    (id: string, patch: Partial<LineDestination>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          lineDestinations: prev.lineDestinations.map((d) => (d.id === id ? { ...d, ...patch } : d)),
        }),
        {
          action: 'UPDATE_LINE_DESTINATION',
          entityType: 'line_destination',
          entityId: id,
          summary: `อัปเดตปลายทาง LINE ${id}`,
        }
      );
    },
    [mutateWithAudit]
  );

  const createOutboxDraft = useCallback(
    (input: {
      destinationId: string;
      recordType: NotificationOutboxItem['recordType'];
      recordId: string | null;
      messagePreview: string;
      ruleId?: string | null;
    }): NotificationOutboxItem => {
      const dest =
        state.lineDestinations.find((d) => d.id === input.destinationId) ??
        state.lineDestinations[0];
      const warnings = evaluateLinePolicyWarnings(input.messagePreview, dest);
      const item: NotificationOutboxItem = {
        id: uid('outbox'),
        ruleId: input.ruleId ?? null,
        destinationId: dest.id,
        destinationName: dest.displayName,
        destinationType: dest.destinationType,
        recordType: input.recordType,
        recordId: input.recordId,
        messagePreview: input.messagePreview,
        approvalStatus: dest.requiresApproval ? 'pending_approval' : 'approved',
        approvedBy: dest.requiresApproval ? null : state.activeActorName,
        approvedAt: dest.requiresApproval ? null : new Date().toISOString(),
        status: 'queued',
        policyWarnings: warnings,
        attempt: 0,
        queuedAt: new Date().toISOString(),
        sentAt: null,
        resultNote: dest.requiresApproval
          ? 'รอตรวจสอบและอนุมัติข้อความก่อนจำลองการส่ง'
          : 'พร้อมจำลองการส่ง (Phase 1 Simulation Only)',
      };
      mutateWithAudit(
        (prev) => ({ ...prev, outbox: [item, ...prev.outbox] }),
        {
          action: 'QUEUE_LINE_MESSAGE',
          entityType: 'line_outbox',
          entityId: item.id,
          summary: `สร้างร่างข้อความ LINE ไปยัง "${dest.displayName}" (สถานะ ${item.approvalStatus})`,
        }
      );
      notify(
        dest.requiresApproval
          ? 'ส่งข้อความเข้าคิวรออนุมัติก่อนส่งแล้ว'
          : 'สร้างรายการใน Outbox พร้อมจำลองการส่งแล้ว',
        'info'
      );
      return item;
    },
    [mutateWithAudit, notify, state.activeActorName, state.lineDestinations]
  );

  const approveOutboxItem = useCallback(
    (id: string, approve: boolean) => {
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          outbox: prev.outbox.map((item) =>
            item.id === id
              ? {
                  ...item,
                  approvalStatus: approve ? 'approved' : 'rejected',
                  approvedBy: prev.activeActorName,
                  approvedAt: now,
                  status: approve ? item.status : 'skipped',
                  resultNote: approve
                    ? 'ผ่านการอนุมัติแล้ว — พร้อมจำลองการส่ง (Phase 1)'
                    : 'ไม่อนุมัติข้อความ',
                }
              : item
          ),
        }),
        {
          action: approve ? 'APPROVE_LINE_MSG' : 'REJECT_LINE_MSG',
          entityType: 'line_outbox',
          entityId: id,
          summary: approve ? `อนุมัติข้อความ LINE ${id}` : `ไม่อนุมัติข้อความ LINE ${id}`,
        }
      );
      notify(approve ? 'อนุมัติข้อความเรียบร้อยแล้ว' : 'ปฏิเสธข้อความแล้ว', approve ? 'success' : 'warning');
    },
    [mutateWithAudit, notify]
  );

  const simulateSendOutboxItem = useCallback(
    (id: string) => {
      const item = state.outbox.find((o) => o.id === id);
      if (!item) return;
      if (item.approvalStatus !== 'approved') {
        notify('ข้อความนี้ยังไม่ผ่านการอนุมัติ ไม่สามารถจำลองการส่งได้', 'warning');
        return;
      }
      const now = new Date().toISOString();
      mutateWithAudit(
        (prev) => ({
          ...prev,
          outbox: prev.outbox.map((o) =>
            o.id === id
              ? {
                  ...o,
                  status: 'simulated', // Strictly NEVER 'sent' in Phase 1!
                  attempt: o.attempt + 1,
                  sentAt: now,
                  resultNote:
                    'SIMULATED ONLY (Phase 1): สร้างตัวอย่างและบันทึกประวัติจำลองเรียบร้อย — ไม่มีการส่งออก LINE Messaging API จริง',
                }
              : o
          ),
        }),
        {
          action: 'SIMULATE_LINE_SEND',
          entityType: 'line_outbox',
          entityId: id,
          summary: `จำลองการส่ง LINE (Simulated) ไปยัง "${item.destinationName}" — ไม่มี API call จริง`,
        }
      );
      notify('บันทึกผล "จำลองการส่ง (Simulated)" เรียบร้อยแล้ว (ยังไม่ได้ส่งออก LINE จริง)', 'info');
    },
    [mutateWithAudit, notify, state.outbox]
  );

  const toggleAutomationGlobal = useCallback(
    (enabled: boolean) => {
      mutateWithAudit(
        (prev) => ({ ...prev, automationGlobalEnabled: enabled }),
        {
          action: 'TOGGLE_AUTOMATION_GLOBAL',
          entityType: 'automation',
          entityId: 'global',
          summary: enabled
            ? 'เปิดสวิตช์จำลอง Automation (Phase 1 Preview Only — ไม่ทำงานเบื้องหลังเมื่อปิดเบราว์เซอร์)'
            : 'ปิดสวิตช์ Automation ทั้งระบบ',
        }
      );
    },
    [mutateWithAudit]
  );

  const updateNotificationRule = useCallback(
    (id: string, patch: Partial<NotificationRule>) => {
      mutateWithAudit(
        (prev) => ({
          ...prev,
          notificationRules: prev.notificationRules.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        }),
        {
          action: 'UPDATE_AUTOMATION_RULE',
          entityType: 'automation_rule',
          entityId: id,
          summary: `อัปเดตกฎแจ้งเตือนอัตโนมัติ ${id}`,
        }
      );
    },
    [mutateWithAudit]
  );

  // Staging Import Commit (Idempotent with externalMappings)
  const commitStagingItems = useCallback(
    (items: StagingImportItem[]): { importedTasks: number; importedEvents: number; skipped: number } => {
      const selected = items.filter((i) => i.selected);
      if (selected.length === 0) return { importedTasks: 0, importedEvents: 0, skipped: items.length };

      const now = new Date().toISOString();
      const newTasks: Task[] = [];
      const newEvents: CalendarEvent[] = [];
      const newMappings: HubState['externalMappings'] = [];
      let skipped = items.length - selected.length;

      for (const item of selected) {
        // Double-check exact externalId safety inside commit
        const alreadyExists = state.externalMappings.some(
          (m) => m.externalId === item.externalId && m.provider === item.provider
        );
        if (alreadyExists) {
          skipped++;
          continue;
        }

        if (item.entityType === 'task') {
          const newTaskId = `MW36-IMP-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
          newTasks.push({
            id: newTaskId,
            projectId: 'MW36',
            workstreamId: item.suggestedWorkstreamId || 'WS01',
            parentTaskId: null,
            title: item.title,
            description: item.notes || `นำเข้าผ่าน Staging Review จาก ${item.provider}`,
            objective: '',
            deliverable: '',
            statusId: 'status-unverified',
            priorityId: 'prio-medium',
            startDate: item.startDate,
            dueDate: item.dueDate,
            completedAt: null,
            progressMode: 'manual',
            manualProgress: null,
            weight: 1,
            ownerIds: [],
            suggestedRole: 'รอตรวจสอบจากระบบต้นทาง',
            needsDirectorDecision: false,
            directorDecisionNote: '',
            nextAction: 'ตรวจสอบความเกี่ยวข้องและกำหนดผู้รับผิดชอบ',
            blocker: '',
            budgetEstimate: null,
            notes: `Imported externalId: ${item.externalId} (${item.containerId})`,
            checklist: [],
            dependencyIds: [],
            comments: [],
            recordType: 'imported_task',
            evidenceStatus: 'unverified',
            sourceIds: [],
            sourceType: item.provider === 'lifeos_2570' ? 'lifeos_2570' : 'google_tasks',
            externalId: item.externalId,
            externalContainerId: item.containerId,
            sourceUrl: item.sourceUrl,
            visibility: 'internal',
            verifiedAt: null,
            archivedAt: null,
            createdAt: now,
            updatedAt: now,
          });
          newMappings.push({
            id: uid('map'),
            provider: item.provider,
            externalContainerId: item.containerId,
            externalId: item.externalId,
            entityType: 'task',
            localId: newTaskId,
            sourceUrl: item.sourceUrl,
            lastSyncedAt: now,
          });
        } else {
          const newEvId = `imp-cal-${Math.random().toString(36).slice(2, 6)}`;
          newEvents.push({
            id: newEvId,
            title: item.title,
            start: item.startDate || now.slice(0, 10),
            end: item.endDate || item.startDate || now.slice(0, 10),
            allDay: item.allDay ?? true,
            timezone: 'Asia/Bangkok',
            location: 'โรงพยาบาลแม่วาง',
            sourceType: item.provider === 'lifeos_2570' ? 'lifeos_2570' : 'google_calendar',
            sourceCalendarId: item.containerId,
            sourceCalendarName: item.provider === 'lifeos_2570' ? 'LifeOS 2570 (โฟลเดอร์ 36 ปี)' : 'Google Calendar Staging',
            externalId: item.externalId,
            sourceUrl: item.sourceUrl,
            calendarStatus: 'confirmed',
            verificationStatus: 'calendar_schedule_only',
            completionStatus: 'unverified',
            linkedTaskId: null,
            suggestedWorkstreamCodes: [item.suggestedWorkstreamId || 'WS01'],
            notes: item.notes,
          });
          newMappings.push({
            id: uid('map'),
            provider: item.provider,
            externalContainerId: item.containerId,
            externalId: item.externalId,
            entityType: 'event',
            localId: newEvId,
            sourceUrl: item.sourceUrl,
            lastSyncedAt: now,
          });
        }
      }

      if (newTasks.length > 0 || newEvents.length > 0) {
        mutateWithAudit(
          (prev) => ({
            ...prev,
            tasks: [...newTasks, ...prev.tasks],
            events: [...prev.events, ...newEvents],
            externalMappings: [...newMappings, ...prev.externalMappings],
          }),
          {
            action: 'STAGING_IMPORT_COMMIT',
            entityType: 'integration',
            entityId: 'staging',
            summary: `นำเข้าจาก Staging Review: งานใหม่ ${newTasks.length} รายการ, นัดหมายใหม่ ${newEvents.length} รายการ (ข้าม/กันซ้ำ ${skipped} รายการ)`,
          }
        );
        notify(`นำเข้าสำเร็จ: งาน ${newTasks.length} รายการ, นัดหมาย ${newEvents.length} รายการ`, 'success');
      } else {
        notify('ไม่มีรายการใหม่ที่นำเข้า (รายการที่เลือกซ้ำกับข้อมูลเดิม)', 'warning');
      }

      return { importedTasks: newTasks.length, importedEvents: newEvents.length, skipped };
    },
    [mutateWithAudit, notify, state.externalMappings]
  );

  const recordProgressSnapshot = useCallback(
    (note: string): ProgressSnapshot => {
      const m = computeDashboardMetrics(state);
      const snap: ProgressSnapshot = {
        id: uid('snap'),
        asOf: new Date().toISOString(),
        label: `รอบทบทวน #${state.snapshots.length + 1}`,
        overallProgress: m.overallProgress,
        coveragePct: m.overallCoveragePct,
        reportedCount: m.reportedTasksCount,
        activeCount: m.totalActiveTasks,
        workstreamSnapshots: m.workstreamMetrics.map((wm) => ({
          workstreamId: wm.workstream.id,
          progress: wm.progress,
          coveragePct: wm.coveragePct,
        })),
        recordedBy: state.activeActorName,
        note: note.trim() || 'บันทึก Snapshot ความก้าวหน้าจริงประจำสัปดาห์',
      };
      mutateWithAudit(
        (prev) => ({ ...prev, snapshots: [...prev.snapshots, snap] }),
        {
          action: 'RECORD_SNAPSHOT',
          entityType: 'progress_snapshot',
          entityId: snap.id,
          summary: `บันทึก Snapshot ความก้าวหน้าจริง (${snap.overallProgress !== null ? `${snap.overallProgress}%` : 'ยังไม่รายงาน'}, ครอบคลุม ${snap.coveragePct}%)`,
        }
      );
      notify('บันทึก Snapshot ความก้าวหน้าจริงเรียบร้อยแล้ว', 'success');
      return snap;
    },
    [mutateWithAudit, notify, state]
  );

  const exportFullJsonBackup = useCallback((): string => {
    const payload = {
      exportedAt: new Date().toISOString(),
      exportNotice:
        'ไฟล์สำรองข้อมูลโครงสร้างและ Metadata ของ MW 36 Project Hub (ไม่รวมไฟล์ Binary Blob ที่อัปโหลดไว้ใน IndexedDB — กรุณาดาวน์โหลดไฟล์ต้นฉบับแยกต่างหาก และไม่มี Secret/Token ใดๆ ในไฟล์นี้)',
      hubState: state,
    };
    return JSON.stringify(payload, null, 2);
  }, [state]);

  const importFullJsonBackup = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        const candidate: HubState = parsed.hubState ?? parsed;
        if (!candidate || !Array.isArray(candidate.tasks) || !Array.isArray(candidate.workstreams)) {
          return { ok: false, error: 'โครงสร้างไฟล์ JSON ไม่ตรงตามรูปแบบ MW 36 Project Hub' };
        }
        setState(candidate);
        notify('นำเข้าไฟล์สำรองข้อมูลเรียบร้อยแล้ว', 'success');
        return { ok: true };
      } catch {
        return { ok: false, error: 'ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบรูปแบบไฟล์' };
      }
    },
    [notify]
  );

  const resetToSeedData = useCallback(async () => {
    await clearHubState();
    const fresh = createInitialHubState();
    setState(fresh);
    await saveHubState(fresh);
    notify('รีเซ็ตระบบกลับสู่ข้อมูล Seed ตั้งต้นเรียบร้อยแล้ว', 'info');
  }, [notify]);

  const value: HubContextValue = {
    state,
    metrics,
    permissions,
    isLoading,
    storageNotice,
    activeNav,
    setActiveNav,
    workspaceWorkstreamFilter,
    setWorkspaceWorkstreamFilter,
    selectedTaskId,
    openTaskDrawer: (taskId) => setSelectedTaskId(taskId),
    closeTaskDrawer: () => setSelectedTaskId(null),
    openWeeklyReportModal: () => setWeeklyReportOpen(true),
    weeklyReportOpen,
    setWeeklyReportOpen,
    toasts,
    notify,
    switchRole,
    updateProjectMeta,
    createTask,
    updateTask,
    duplicateTask,
    archiveTask,
    restoreTask,
    addTaskComment,
    addTaskDependency,
    removeTaskDependency,
    updateReviewQueueItem,
    createWorkstream,
    updateWorkstream,
    reorderWorkstream,
    archiveWorkstreamSafe,
    restoreWorkstream,
    updateStatusConfig,
    updatePriorityConfig,
    addDocumentCategory,
    addPerson,
    updatePerson,
    addStakeholder,
    updateStakeholder,
    addStakeholderLog,
    updateCalendarEvent,
    addManualCalendarEvent,
    addMeeting,
    addMeetingDecision,
    updateMeetingDecision,
    uploadDocumentFiles,
    addExternalDocumentLink,
    updateDocument,
    archiveDocument,
    restoreDocument,
    linkDocument,
    unlinkDocument,
    getDocumentBlobUrl,
    addTransaction,
    updateTransactionStatus,
    addLineDestination,
    updateLineDestination,
    createOutboxDraft,
    approveOutboxItem,
    simulateSendOutboxItem,
    toggleAutomationGlobal,
    updateNotificationRule,
    commitStagingItems,
    recordProgressSnapshot,
    exportFullJsonBackup,
    importFullJsonBackup,
    resetToSeedData,
  };

  return <HubContext.Provider value={value}>{children}</HubContext.Provider>;
};

export function useHub(): HubContextValue {
  const ctx = useContext(HubContext);
  if (!ctx) throw new Error('useHub must be used within HubProvider');
  return ctx;
}
