/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BellRing,
  BookOpenCheck,
  CalendarRange,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileBarChart2,
  FolderOpen,
  Landmark,
  LayoutDashboard,
  Menu,
  MessageSquareText,
  Settings,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import { HubProvider, ROLE_LABELS, useHub } from './context/HubContext';
import { OFFICIAL_LOGO_TRANSPARENT } from './data/officialAssets';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { WeeklyReportModal } from './components/WeeklyReportModal';
import { AutomationIntegrations } from './components/views/AutomationIntegrations';
import { DataSettings } from './components/views/DataSettings';
import { DirectorsAttention } from './components/views/DirectorsAttention';
import { DocumentCenter } from './components/views/DocumentCenter';
import { ExecutiveOverview } from './components/views/ExecutiveOverview';
import { FundraisingFinance } from './components/views/FundraisingFinance';
import { LineCommunicationCenter } from './components/views/LineCommunicationCenter';
import { MasterTimeline } from './components/views/MasterTimeline';
import { MeetingDecisionLog } from './components/views/MeetingDecisionLog';
import { ProjectWorkspace } from './components/views/ProjectWorkspace';
import { TeamStakeholders } from './components/views/TeamStakeholders';
import type { NavSection, UserRole } from './types/mw36';

interface NavItem {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'main' | 'more';
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'หน้าหลักโครงการ', icon: LayoutDashboard, group: 'main' },
  { id: 'director', label: 'เรื่องรอ ผอ. อนุมัติ', icon: ShieldAlert, group: 'main' },
  { id: 'workspace', label: 'ติดตามงานทั้งหมด', icon: ClipboardList, group: 'main' },
  { id: 'timeline', label: 'ปฏิทินและกำหนดการ', icon: CalendarRange, group: 'main' },
  { id: 'finance', label: 'การเงินและบริจาค', icon: Landmark, group: 'main' },
  { id: 'documents', label: 'สื่อและเอกสาร', icon: FolderOpen, group: 'main' },
  { id: 'team', label: 'คณะทำงานและภาคี', icon: Users, group: 'more' },
  { id: 'meetings', label: 'สรุปประชุมและมติ', icon: BookOpenCheck, group: 'more' },
  { id: 'line', label: 'ส่งข้อความ LINE', icon: MessageSquareText, group: 'more' },
  { id: 'automation', label: 'เชื่อมต่อ Google / Tasks', icon: BellRing, group: 'more' },
  { id: 'settings', label: 'ตั้งค่าและสิทธิ์ผู้ใช้', icon: Settings, group: 'more' },
];

const Shell: React.FC = () => {
  const {
    state,
    metrics,
    isLoading,
    activeNav,
    setActiveNav,
    setWorkspaceWorkstreamFilter,
    openWeeklyReportModal,
    switchRole,
    toasts,
  } = useHub();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(true);

  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const handleSelectNav = (id: NavSection) => {
    if (id !== 'workspace') {
      setWorkspaceWorkstreamFilter(null);
    }
    setActiveNav(id);
    setMobileMenuOpen(false);
  };

  const renderNavButton = (item: NavItem, collapsed: boolean) => {
    const Icon = item.icon;
    const active = activeNav === item.id;
    const badgeCount =
      item.id === 'director'
        ? metrics.directorDecisionCount
        : item.id === 'line'
        ? state.outbox.filter((o) => o.approvalStatus === 'pending_approval').length
        : 0;

    return (
      <button
        key={item.id}
        onClick={() => handleSelectNav(item.id)}
        title={collapsed ? item.label : undefined}
        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
          active
            ? 'bg-[#8C5214] text-white shadow-xs'
            : 'text-[#4E2A0E] hover:bg-[#FDF2D4]'
        }`}
      >
        <span className="flex items-center gap-3 min-w-0">
          <Icon
            className={`h-4 w-4 shrink-0 ${active ? 'text-[#FDE68A]' : 'text-[#9A6B2F]'}`}
          />
          {!collapsed && <span className="truncate">{item.label}</span>}
        </span>
        {!collapsed && badgeCount > 0 && (
          <span
            className={`tabular-nums text-xs font-semibold ${
              active ? 'text-[#FDE68A]' : 'text-[#B45309]'
            }`}
          >
            {badgeCount}
          </span>
        )}
      </button>
    );
  };

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full flex-col justify-between bg-[#FFFDF7] border-r border-[#EFE2C4]">
      <div className="flex flex-col min-h-0 flex-1">
        {/* Official 36-Year Lanna Logo Header */}
        <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-gradient-to-b from-[#FFF7DF] to-[#FFFDF7] px-4 py-3.5">
          <button
            onClick={() => handleSelectNav('overview')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <img
              src={OFFICIAL_LOGO_TRANSPARENT}
              alt="ครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง"
              className={collapsed ? 'h-10 w-10 object-contain shrink-0' : 'h-12 w-12 object-contain shrink-0'}
            />
            {!collapsed && (
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-bold text-[#4E2A0E]">
                  36 ปี รพ.แม่วาง
                </div>
                <div className="truncate text-[11px] font-medium text-[#A66A15]">
                  เคียงอยู่ คู่คนแม่วาง
                </div>
              </div>
            )}
          </button>

          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#FDF2D4] hover:text-[#4E2A0E]"
            aria-label={collapsed ? 'ขยายแถบด้านข้าง' : 'ย่อแถบด้านข้าง'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        {/* Clean 2-Group Navigation */}
        <nav className="p-3 space-y-5 overflow-y-auto flex-1">
          <div className="space-y-1">
            {!collapsed && (
              <div className="px-3 pb-1 text-[11px] font-semibold text-[#9A7B56]">
                เมนูหลัก
              </div>
            )}
            {NAV_ITEMS.filter((i) => i.group === 'main').map((item) =>
              renderNavButton(item, collapsed)
            )}
          </div>

          <div className="space-y-1 border-t border-[#F4E9CE] pt-3">
            {!collapsed ? (
              <button
                onClick={() => setMoreMenuOpen(!moreMenuOpen)}
                className="flex w-full items-center justify-between px-3 pb-1 text-[11px] font-semibold text-[#9A7B56] hover:text-[#4E2A0E]"
              >
                <span>เครื่องมือคณะทำงาน</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${moreMenuOpen ? '' : '-rotate-90'}`}
                />
              </button>
            ) : null}

            {(moreMenuOpen || collapsed) &&
              NAV_ITEMS.filter((i) => i.group === 'more').map((item) =>
                renderNavButton(item, collapsed)
              )}
          </div>
        </nav>
      </div>

      {/* Minimal Warm Footer */}
      {!collapsed && (
        <div className="border-t border-[#EFE2C4] bg-[#FFF8E6] px-4 py-2.5 text-[11px] text-[#7C5D3E]">
          บันทึกข้อมูลอัตโนมัติในเครื่องนี้
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FFFBF0] text-[#3B2313]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-150 no-print ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile / Tablet Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-[#2C1A0B]/45 backdrop-blur-xs no-print">
          <div className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            {renderSidebarContent(false)}
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="ปิดเมนู"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#FDF2D4]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Warm Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#EFE2C4] bg-[#FFFDF7]/95 backdrop-blur-xs px-4 sm:px-6 h-16 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="เปิดเมนูนำทาง"
              className="lg:hidden rounded-lg p-2 -ml-1 text-[#4E2A0E] hover:bg-[#FDF2D4]"
            >
              <Menu className="h-5 w-5" />
            </button>

            <img
              src={OFFICIAL_LOGO_TRANSPARENT}
              alt="36 ปี รพ.แม่วาง"
              className="lg:hidden h-9 w-9 object-contain shrink-0"
            />

            <div className="min-w-0">
              <div className="font-display text-base sm:text-lg font-bold text-[#4E2A0E] truncate">
                {currentNavItem.label}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs">
              <span className="text-[#7C5D3E] whitespace-nowrap">มุมมอง:</span>
              <select
                aria-label="เลือกบทบาทผู้ใช้งาน"
                value={state.activeRole}
                onChange={(e) => switchRole(e.target.value as UserRole)}
                className="rounded-lg border border-[#E5D3AD] bg-[#FFF9EB] px-3 py-1.5 text-xs font-medium text-[#4E2A0E] focus:border-[#C88A1E] focus:outline-none"
              >
                {(Object.keys(ROLE_LABELS) as UserRole[]).map((rk) => (
                  <option key={rk} value={rk}>
                    {ROLE_LABELS[rk].label}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={openWeeklyReportModal}
              className="inline-flex items-center gap-2 rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              <FileBarChart2 className="h-4 w-4 text-[#FDE68A]" />
              <span className="hidden sm:inline">สรุปประจำสัปดาห์</span>
              <span className="sm:hidden">สรุปงาน</span>
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1380px] w-full mx-auto">
          {isLoading ? (
            <div className="space-y-5">
              <div className="h-48 rounded-2xl bg-[#F3E5C2]/50 animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="h-28 rounded-2xl bg-[#F3E5C2]/50 animate-pulse" />
                ))}
              </div>
            </div>
          ) : (
            <>
              {activeNav === 'overview' && <ExecutiveOverview />}
              {activeNav === 'director' && <DirectorsAttention />}
              {activeNav === 'workspace' && <ProjectWorkspace />}
              {activeNav === 'timeline' && <MasterTimeline />}
              {activeNav === 'team' && <TeamStakeholders />}
              {activeNav === 'finance' && <FundraisingFinance />}
              {activeNav === 'documents' && <DocumentCenter />}
              {activeNav === 'meetings' && <MeetingDecisionLog />}
              {activeNav === 'line' && <LineCommunicationCenter />}
              {activeNav === 'automation' && <AutomationIntegrations />}
              {activeNav === 'settings' && <DataSettings />}
            </>
          )}
        </main>
      </div>

      {/* Global Drawers & Modals */}
      <TaskDetailDrawer />
      <WeeklyReportModal />

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-lg bg-white ${
                t.tone === 'success'
                  ? 'border-[#15803D]/40 text-[#15803D]'
                  : t.tone === 'error'
                  ? 'border-[#B91C1C]/40 text-[#B91C1C]'
                  : t.tone === 'warning'
                  ? 'border-[#B45309]/40 text-[#92400E]'
                  : 'border-[#E5D3AD] text-[#4E2A0E]'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <HubProvider>
      <Shell />
    </HubProvider>
  );
}
