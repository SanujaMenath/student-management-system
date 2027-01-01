"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Search,
  UserRound,
} from "lucide-react";
import { logout } from "@/actions/auth";

const navItems = [
  { label: "Dashboard", href: "/parent/dashboard", icon: LayoutDashboard },
  {
    label: "Learning management",
    href: "/parent/learning-management",
    icon: BookOpen,
  },
  { label: "Attendance", href: "/parent/attendance", icon: BarChart3 },
  { label: "Fees & payments", href: "/parent/fees", icon: CircleDollarSign },
  { label: "Messages", href: "/parent/messages", icon: MessageSquare },
  { label: "Events", href: "/parent/events", icon: CalendarDays },
  { label: "Announcements", href: "/parent/announcements", icon: Bell },
  { label: "Child profile", href: "/parent/child-profile", icon: UserRound },
];

export default function ParentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-screen bg-[#F5F8F7] font-sans text-[#374151]">
      <aside className="sticky top-0 h-screen w-72 shrink-0 select-none bg-[#082F27] p-5 text-white hidden lg:block">
        <div className="flex flex-col justify-between h-full">
          {/* Logo / Header */}
          <div className="shrink-0 pb-7 border-b border-white/15 pt-1 px-1">
            <div className="flex items-center gap-3">
              <div className="shrink-0 rounded-lg bg-white p-1">
                <Image
                  src="/Handahamy Educational Institute Logo.png"
                  alt="Handahamy Educational Institute"
                  width={48}
                  height={48}
                  className="h-12 w-12 object-contain"
                />
              </div>
              <div>
                <h1 className="font-sans text-[20px] font-bold tracking-wide text-white uppercase">
                  HANDAHAMY
                </h1>
                <p className="mt-1 font-sans text-[11px] font-semibold uppercase tracking-widest text-white">
                  EDUCATIONAL INSTITUTE
                </p>
              </div>
            </div>
          </div>

          {/* Section Tag */}
          <div className="shrink-0 mt-7 mb-3 px-4 text-[12px] font-normal uppercase tracking-widest text-[rgba(167,243,208,0.6)]">
            PARENT PORTAL
          </div>

          {/* Scrollable Middle Navigation */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <nav className="space-y-2 pb-2" aria-label="Parent navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center justify-between rounded-[12px] px-4 py-3.5 text-[14px] transition-colors ${
                      isActive
                        ? "bg-[#187055] text-white font-semibold rounded-[12px]"
                        : "font-normal text-[rgba(236,253,245,0.85)] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-4">
                      <Icon className="h-5 w-5 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {isActive && (
                      <ChevronRight className="h-4 w-4 shrink-0 text-white" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Footer */}
          <div className="shrink-0 pt-4 border-t border-white/15 space-y-2.5">
            <form action={logout}>
              <button
                type="submit"
                className="flex w-full items-center gap-3 rounded-[12px] border border-white/15 px-4 py-3.5 text-[14px] font-semibold text-[rgba(236,253,245,0.85)] transition-colors hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-5 w-5 shrink-0" />
                <span>Logout</span>
              </button>
            </form>

            <div className="flex items-center justify-between rounded-[12px] border border-white/10 bg-white/5 p-3">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#187055] text-[12px] font-semibold text-white">
                  PS
                </div>
                <div>
                  <div className="text-[14px] font-semibold leading-tight text-white">
                    Parent account
                  </div>
                  <div className="text-[12px] font-medium text-emerald-200/70">
                    Parent
                  </div>
                </div>
              </div>
              <ChevronDown className="h-4 w-4 text-emerald-200/60" />
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-[96px] items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-6 lg:px-10">
          <div className="flex w-full max-w-[512px] items-center gap-3 rounded-[12px] bg-[#F5F8F7] px-4 py-3">
            <Search className="h-5 w-5 shrink-0 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search learning resources..."
              aria-label="Search learning resources"
              className="w-full bg-transparent text-[14px] text-[#374151] placeholder:text-[#9CA3AF] outline-none"
            />
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <button
              type="button"
              aria-label="View notifications"
              className="relative rounded-[12px] bg-[#F5F8F7] p-3 text-[#082F27] transition-colors hover:bg-[#E8F0EC]"
            >
              <Bell className="h-5 w-5 text-[#082F27]" />
              <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#EF4444] text-[12px] font-medium text-white">
                2
              </span>
            </button>
            <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#187055] text-[14px] font-semibold text-white">
              P
            </div>
          </div>
        </header>

        <main className="flex-1 bg-[#F5F8F7] py-10 px-6 lg:px-10">
          <div className="max-w-[1280px] mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
