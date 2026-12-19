export type EvidenceStatus =
  | 'documented'
  | 'draft'
  | 'proposed'
  | 'scheduled'
  | 'conflicting'
  | 'unverified'
  | 'verified';

export type SemanticState =
  | 'unverified'
  | 'todo'
  | 'in_progress'
  | 'blocked'
  | 'review'
  | 'done'
  | 'cancelled';

export type VisibilityLevel = 'internal' | 'restricted' | 'approved_public';

export type UserRole = 'director' | 'admin' | 'team_leader' | 'viewer';

export type NavSection =
  | 'overview'
  | 'director'
  | 'workspace'
  | 'timeline'
  | 'team'
  | 'finance'
  | 'documents'
  | 'meetings'
  | 'line'
  | 'automation'
  | 'settings';

export interface ProjectMeta {
  id: string;
  name: string;
  slogan: string;
  organization: string;
  eventDate: string; // YYYY-MM-DD (Asia/Bangkok)
  timezone: string;
  draftStartDate: string;
  draftEndDate: string;
  approvedStartDate: string | null;
  approvedEndDate: string | null;
  approvalStatus: EvidenceStatus;
  objective: string;
  internalFundraisingTargetTHB: number | null; // internal only, never default 8M public
  approvedBudgetTHB: number | null;
  progressCalculationMode: 'workstream_weighted' | 'milestone_weighted';
  officialLogoDocumentId: string | null;
  updatedAt: string;
}

export interface Workstream {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  order: number;
  weight: number;
  active: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TaskStatusConfig {
  id: string;
  label: string;
  color: string;
  order: number;
  semanticState: SemanticState;
  active: boolean;
}

export interface PriorityConfig {
  id: string;
  label: string;
  rank: number; // 1 = highest
  color: string;
  active: boolean;
}

export interface ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  weight: number;
  dueDate: string | null;
  completedAt: string | null;
  order: number;
}

export interface TaskComment {
  id: string;
  authorName: string;
  authorRole: UserRole;
  text: string;
  createdAt: string;
}

export interface Task {
  id: string;
  projectId: string;
  workstreamId: string;
  parentTaskId: string | null;
  title: string;
  description: string;
  objective: string;
  deliverable: string;
  statusId: string;
  priorityId: string;
  startDate: string | null; // YYYY-MM-DD
  dueDate: string | null; // YYYY-MM-DD
  completedAt: string | null;
  progressMode: 'manual' | 'checklist' | 'subtask_rollup';
  manualProgress: number | null; // null = unverified / not reported
  weight: number;
  ownerIds: string[];
  suggestedRole: string;
  needsDirectorDecision: boolean;
  directorDecisionNote: string;
  nextAction: string;
  blocker: string;
  budgetEstimate: number | null;
  notes: string;
  checklist: ChecklistItem[];
  dependencyIds: string[];
  comments: TaskComment[];
  recordType: 'backlog_candidate' | 'meeting_action' | 'confirmed_task' | 'imported_task';
  evidenceStatus: EvidenceStatus;
  sourceIds: string[];
  sourceType: 'seed' | 'manual' | 'google_tasks' | 'lifeos_2570' | 'meeting_action';
  externalId: string | null;
  externalContainerId: string | null;
  sourceUrl: string | null;
  assignedOrganizationAsRecorded?: string;
  targetWindowAsRecorded?: string;
  calculatedReviewWindow?: string[];
  reviewersAsRecorded?: string[];
  visibility: VisibilityLevel;
  verifiedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  workstreamId: string;
  taskId: string | null;
  title: string;
  targetDate: string | null;
  achievedAt: string | null;
  weight: number;
  evidenceStatus: EvidenceStatus;
  status: SemanticState;
  sourceIds: string[];
  candidateDates?: string[];
  condition?: string;
  note?: string;
  isHistorical: boolean;
}

export interface Person {
  id: string;
  name: string;
  title: string;
  role: string;
  teamId: string | null;
  contactInfo: string; // restricted visibility
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  name: string;
  workstreamId: string | null;
  description: string;
  active: boolean;
}

export interface ContactLog {
  id: string;
  stakeholderId: string;
  date: string;
  summary: string;
  outcome: string;
  nextContactDate: string | null;
  recordedBy: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  category: string;
  contactStatus: 'unverified' | 'proposed' | 'contacted' | 'confirmed' | 'declined';
  confirmed: boolean | null;
  coordinatorId: string | null;
  contactDetail: string;
  notes: string;
  nextContactDate: string | null;
  linkedTaskId: string | null;
  sourceIds: string[];
  visibility: VisibilityLevel;
  logs: ContactLog[];
  updatedAt: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start: string; // ISO date or datetime
  end: string; // ISO date (exclusive for allDay) or datetime
  allDay: boolean;
  timezone: string;
  location: string;
  sourceType: 'google_calendar' | 'manual' | 'lifeos_2570';
  sourceCalendarId: string | null;
  sourceCalendarName: string;
  externalId: string | null;
  sourceUrl: string | null;
  calendarStatus: 'confirmed' | 'tentative' | 'cancelled';
  verificationStatus: 'calendar_schedule_only' | 'verified_held' | 'postponed' | 'cancelled';
  completionStatus: 'unverified' | 'held' | 'not_held';
  linkedTaskId: string | null;
  suggestedWorkstreamCodes: string[];
  notes: string;
  lifeOsTodoistId?: string | null;
}

export interface MeetingDecision {
  id: string;
  text: string;
  decisionStatus: 'pending' | 'approved' | 'rejected' | 'deferred';
  approvedBy: string | null;
  approvedAt: string | null;
  actionTaskId: string | null;
  evidenceNote: string;
}

export interface Meeting {
  id: string;
  eventId: string | null;
  title: string;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  participants: string[];
  agenda: string;
  minutes: string;
  evidenceStatus: EvidenceStatus;
  sourceIds: string[];
  decisions: MeetingDecision[];
  createdAt: string;
  updatedAt: string;
}

export interface DocumentCategory {
  id: string;
  name: string;
  order: number;
  active: boolean;
}

export interface DocumentRecord {
  id: string;
  title: string;
  categoryId: string;
  storageProvider: 'indexeddb_blob' | 'external_url' | 'folder_index_ref';
  storageKey: string | null; // blob key in IndexedDB
  originalName: string;
  mime: string;
  size: number;
  version: string;
  visibility: VisibilityLevel;
  approvedForPublic: boolean;
  uploadedBy: string;
  uploadedAt: string;
  externalUrl: string | null;
  notes: string;
  archivedAt: string | null;
}

export interface DocumentLink {
  id: string;
  documentId: string;
  entityType: 'task' | 'meeting' | 'finance' | 'workstream' | 'decision';
  entityId: string;
  createdAt: string;
}

export interface FolderIndexItem {
  index: number;
  name: string;
  libraryFileId: string;
  format: string;
  modifiedAt: string;
  sizeBytes: number;
  modelGenerated: boolean;
  reviewStatus: string;
}

export interface FinancialScenario {
  id: string;
  label: string;
  minTHB: number;
  maxTHB: number;
  type:
    | 'estimate'
    | 'direct_cost'
    | 'draft_fundraising_forecast'
    | 'draft_expenses'
    | 'conditional_calculation';
  sourceIds: string[];
  evidenceStatus: EvidenceStatus;
  visibility: VisibilityLevel;
  includeInActualTotals: false;
  approvalStatus: EvidenceStatus;
  note?: string;
}

export interface DraftExpenseItem {
  label: string;
  amountTHB: number;
  evidenceStatus: EvidenceStatus;
  sourceIds: string[];
}

export interface FundraisingTransaction {
  id: string;
  type: 'income' | 'expense' | 'pledge';
  category: string;
  description: string;
  amountTHB: number;
  date: string;
  reference: string;
  donorOrPayee: string; // restricted
  verificationStatus: 'pending_verification' | 'verified' | 'approved' | 'rejected';
  reconciled: boolean;
  visibility: VisibilityLevel;
  workstreamId: string | null;
  documentId: string | null;
  recordedBy: string;
  approvedBy: string | null;
  approvedAt: string | null;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface LineDestination {
  id: string;
  displayName: string;
  destinationType: 'internal_group' | 'working_group' | 'oa_public_audience';
  externalRef: string; // placeholder/groupId ref in Phase 2, no secret
  visibility: VisibilityLevel;
  requiresApproval: boolean;
  active: boolean;
}

export interface NotificationTemplate {
  id: string;
  name: string;
  triggerType: string;
  body: string;
  audienceType: 'internal' | 'public_oa';
}

export interface NotificationRule {
  id: string;
  name: string;
  trigger:
    | 'task_assigned'
    | 'due_in_7d'
    | 'due_in_3d'
    | 'due_in_1d'
    | 'overdue'
    | 'director_approval'
    | 'task_blocked'
    | 'meeting_decision'
    | 'weekly_summary'
    | 'countdown'
    | 'approved_fundraising';
  destinationIds: string[];
  templateId: string;
  schedule: string;
  timezone: string;
  enabled: boolean;
  approvalRequired: boolean;
  quietHours: string;
  dedupWindowHours: number;
}

export interface NotificationOutboxItem {
  id: string;
  ruleId: string | null;
  destinationId: string;
  destinationName: string;
  destinationType: LineDestination['destinationType'];
  recordType: 'task' | 'weekly_report' | 'meeting' | 'finance' | 'manual';
  recordId: string | null;
  messagePreview: string;
  approvalStatus: 'draft' | 'pending_approval' | 'approved' | 'rejected';
  approvedBy: string | null;
  approvedAt: string | null;
  status: 'queued' | 'simulated' | 'sent' | 'failed' | 'skipped';
  policyWarnings: string[];
  attempt: number;
  queuedAt: string;
  sentAt: string | null;
  resultNote: string;
}

export interface IntegrationConfig {
  id: string;
  provider:
    | 'google_calendar'
    | 'google_tasks'
    | 'google_drive'
    | 'lifeos_2570'
    | 'mw_strategy'
    | 'line_messaging_api';
  displayName: string;
  roleDescription: string;
  mode: 'read_only_staging' | 'outbound_approval_only' | 'summary_export_only';
  status: 'not_connected' | 'configured' | 'test_passed' | 'active' | 'failed';
  enabled: boolean;
  targetScope: string;
  lastSyncedAt: string | null;
  lastError: string | null;
  protectionRule: string;
}

export interface ExternalMapping {
  id: string;
  provider: string;
  externalContainerId: string;
  externalId: string;
  entityType: 'task' | 'event' | 'document';
  localId: string;
  sourceUrl: string | null;
  lastSyncedAt: string;
}

export interface ProgressSnapshot {
  id: string;
  asOf: string; // ISO datetime
  label: string;
  overallProgress: number | null;
  coveragePct: number;
  reportedCount: number;
  activeCount: number;
  workstreamSnapshots: Array<{
    workstreamId: string;
    progress: number | null;
    coveragePct: number;
  }>;
  recordedBy: string;
  note: string;
}

export interface ReviewQueueItem {
  id: string;
  workstreamId: string;
  title: string;
  sourceIds: string[];
  state: 'needs_review' | 'in_review' | 'resolved';
  resolutionNote: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
  visibility: VisibilityLevel;
}

export interface KnowledgeFact {
  id: string;
  label: string;
  sourceIds: string[];
  evidenceStatus: EvidenceStatus;
  visibility?: VisibilityLevel;
}

export interface SourceReference {
  id: string;
  title: string;
  kind: string;
  sourcePointer: string | null;
  documentDate: string | null;
  evidenceStatus: EvidenceStatus;
}

export interface AuditLog {
  id: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string;
  timestamp: string;
  summary: string;
}

export interface StagingImportItem {
  stagingId: string;
  provider: 'google_tasks' | 'google_calendar' | 'lifeos_2570';
  containerId: string;
  externalId: string;
  entityType: 'task' | 'event';
  title: string;
  dueDate: string | null;
  startDate: string | null;
  endDate: string | null;
  allDay?: boolean;
  notes: string;
  suggestedWorkstreamId: string;
  sourceUrl: string | null;
  duplicateStatus: 'new' | 'exact_match_existing' | 'possible_duplicate';
  matchedLocalId: string | null;
  matchedLocalTitle: string | null;
  selected: boolean;
}

export interface HubState {
  schemaVersion: string;
  seededAt: string;
  activeRole: UserRole;
  activeActorName: string;
  automationGlobalEnabled: boolean;
  project: ProjectMeta;
  workstreams: Workstream[];
  statuses: TaskStatusConfig[];
  priorities: PriorityConfig[];
  documentCategories: DocumentCategory[];
  tasks: Task[];
  milestones: Milestone[];
  people: Person[];
  teams: Team[];
  stakeholders: Stakeholder[];
  events: CalendarEvent[];
  meetings: Meeting[];
  documents: DocumentRecord[];
  documentLinks: DocumentLink[];
  financialScenarios: FinancialScenario[];
  draftExpenseItems: DraftExpenseItem[];
  transactions: FundraisingTransaction[];
  lineDestinations: LineDestination[];
  notificationTemplates: NotificationTemplate[];
  notificationRules: NotificationRule[];
  outbox: NotificationOutboxItem[];
  integrations: IntegrationConfig[];
  externalMappings: ExternalMapping[];
  snapshots: ProgressSnapshot[];
  reviewQueue: ReviewQueueItem[];
  facts: KnowledgeFact[];
  sources: SourceReference[];
  auditLogs: AuditLog[];
}
