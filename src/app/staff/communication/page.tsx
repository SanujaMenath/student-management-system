'use client';

import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import {
  Bell,
  ClipboardList,
  FilePlus2,
  Megaphone,
  MessageSquareText,
  ShieldAlert,
  type LucideIcon,
} from 'lucide-react';

type CommunicationTab =
  | 'announcements'
  | 'notices'
  | 'notifications'
  | 'report-incident'
  | 'incident-history';

const tabs: { id: CommunicationTab; label: string; icon: LucideIcon }[] = [
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'notices', label: 'Notices', icon: MessageSquareText },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'report-incident', label: 'Report an Incident', icon: ShieldAlert },
  { id: 'incident-history', label: 'Incident History', icon: ClipboardList },
];

function CommunicationPanel({
  icon: Icon,
  eyebrow,
  title,
  description,
  guidance,
}: {
  icon: LucideIcon;
  eyebrow: string;
  title: string;
  description: string;
  guidance: string;
}) {
  return (
    <div className="mx-auto flex min-h-[310px] max-w-2xl flex-col items-center justify-center px-5 py-12 text-center sm:px-10">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F0EC] text-[#187055]">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </div>
      <p className="mt-5 text-[11px] font-semibold tracking-[0.18em] text-[#187055] uppercase">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#082F27] sm:text-2xl">
        {title}
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-6 text-[#6B7280]">{description}</p>
      <div className="mt-7 flex max-w-xl items-start gap-3 rounded-xl border border-[#D8E4DF] bg-[#F5F8F7] px-4 py-3 text-left">
        <FilePlus2 className="mt-0.5 h-4 w-4 shrink-0 text-[#187055]" aria-hidden="true" />
        <p className="text-xs leading-5 text-[#52615B]">{guidance}</p>
      </div>
    </div>
  );
}

function AnnouncementsPanel() {
  return (
    <CommunicationPanel
      icon={Megaphone}
      eyebrow="Shared updates"
      title="Announcements"
      description="A dedicated space for institute-wide and class-targeted announcements relevant to your assigned classes."
      guidance="The announcement feed can be connected here using the existing staff announcements action and item type."
    />
  );
}

function NoticesPanel() {
  return (
    <CommunicationPanel
      icon={MessageSquareText}
      eyebrow="Guidance and circulars"
      title="Notices"
      description="Find administrative circulars, guidelines, term dates, and other notices for staff."
      guidance="This section is isolated from announcements so its existing notices action and response type can be connected independently."
    />
  );
}

function NotificationsPanel() {
  return (
    <CommunicationPanel
      icon={Bell}
      eyebrow="Personal updates"
      title="Notifications"
      description="Review system and personal notifications addressed to your staff account."
      guidance="The notifications list and read-state controls can be added here with the existing notification actions and types."
    />
  );
}

function ReportIncidentPanel() {
  return (
    <CommunicationPanel
      icon={ShieldAlert}
      eyebrow="Student wellbeing"
      title="Report an incident"
      description="Use this area to prepare an incident report for a student in one of your assigned classes."
      guidance="The report form can be implemented independently with the existing assigned-student lookup and incident submission action."
    />
  );
}

function IncidentHistoryPanel() {
  return (
    <CommunicationPanel
      icon={ClipboardList}
      eyebrow="Your submissions"
      title="Incident history"
      description="Review incident reports submitted by you and follow their current review status."
      guidance="The report history can be connected separately using the existing staff incident-history action and incident report type."
    />
  );
}

const tabPanels: Record<CommunicationTab, () => React.ReactNode> = {
  announcements: AnnouncementsPanel,
  notices: NoticesPanel,
  notifications: NotificationsPanel,
  'report-incident': ReportIncidentPanel,
  'incident-history': IncidentHistoryPanel,
};

export default function StaffCommunicationPage() {
  const [activeTab, setActiveTab] = useState<CommunicationTab>('announcements');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIndex: number
  ) => {
    let nextIndex: number | null = null;

    if (event.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (event.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (event.key === 'Home') {
      nextIndex = 0;
    } else if (event.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      event.preventDefault();
      const nextTab = tabs[nextIndex];
      setActiveTab(nextTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <header>
        <div className="flex items-center gap-2">
          <span className="text-[12px] font-medium tracking-widest text-[#187055] uppercase">
            Staff Portal
          </span>
          <span className="text-[#D8E4DF]" aria-hidden="true">•</span>
          <span className="text-[12px] font-medium text-[#6B7280]">Communication</span>
        </div>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#082F27]">
          Communication
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-6 text-[#6B7280]">
          Stay informed, review staff notices, and manage student incident reporting from one place.
        </p>
      </header>

      <section aria-label="Staff communication sections" className="space-y-4">
        <div className="rounded-2xl border border-[#D8E4DF] bg-white p-2 shadow-xs">
          <div
            role="tablist"
            aria-label="Communication sections"
            className="flex gap-1 overflow-x-auto [scrollbar-width:thin]"
          >
            {tabs.map((tab, index) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;

              return (
                <button
                  key={tab.id}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  id={`communication-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-controls={`communication-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-3.5 text-xs font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40 sm:px-4 sm:text-[13px] ${
                    isSelected
                      ? 'bg-[#187055] text-white shadow-xs'
                      : 'text-[#52615B] hover:bg-[#F5F8F7] hover:text-[#082F27]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {tabs.map((tab) => {
          const Panel = tabPanels[tab.id];

          return (
            <section
              key={tab.id}
              id={`communication-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`communication-tab-${tab.id}`}
              tabIndex={0}
              hidden={activeTab !== tab.id}
              className="overflow-hidden rounded-2xl border border-[#D8E4DF] bg-white shadow-xs focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/30"
            >
              <Panel />
            </section>
          );
        })}
      </section>
    </div>
  );
}