

"use client";

import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { logout } from '@/actions/auth';
import { getStaffUnreadNotificationCount } from '@/actions/communication';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  MessageSquare,
  CalendarDays,
  LogOut,
  Search,
  Bell,
  ChevronRight,
  ChevronDown,
  UserRound,
  X,
} from "lucide-react";

type StaffLayoutProps = {
  children: ReactNode;
};

type StaffProfile = {
  fullName: string;
  phone: string;
  email: string;
  notificationPreference: string;
};

const navigation = [
  {
    name: "Dashboard",
    href: "/staff/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "My Students",
    href: "/staff/students",
    icon: Users,
  },
  {
    name: "Learning Materials",
    href: "/staff/learning-materials",
    icon: BookOpen,
  },
  {
    name: "Communication",
    href: "/staff/communication",
    icon: MessageSquare,
  },
  {
    name: "Schedule",
    href: "/staff/schedule",
    icon: CalendarDays,
  },
];

const initialProfile: StaffProfile = {
  fullName: "Dilani Fernando",
  phone: "+94 77 348 2190",
  email: "dilani@handahamy.edu.lk",
  notificationPreference: "Email and system notifications",
};

export default function StaffLayout({
  children,
}: StaffLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  // Header search
  const [headerSearch, setHeaderSearch] = useState("");

  // Logout popup
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  // Staff profile popup
  const [showProfileModal, setShowProfileModal] = useState(false);

  // Saved profile for current session
  const [staffProfile, setStaffProfile] =
    useState<StaffProfile>(initialProfile);

  // Editable profile form
  const [profileForm, setProfileForm] =
    useState<StaffProfile>(initialProfile);

  const [profileSaved, setProfileSaved] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0);

  useEffect(() => {
    let active = true;
    const refreshUnreadCount = async () => {
      try {
        const result = await getStaffUnreadNotificationCount();
        if (active && result.success) setUnreadNotificationCount(result.unreadCount);
      } catch {
        // Keep the count hidden/defaulted if notifications cannot be loaded.
      }
    };

    void refreshUnreadCount();
    window.addEventListener('staff-notifications-updated', refreshUnreadCount);
    return () => {
      active = false;
      window.removeEventListener('staff-notifications-updated', refreshUnreadCount);
    };
  }, []);

  // Get staff initials
  const staffInitials = staffProfile.fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => name.charAt(0).toUpperCase())
    .slice(0, 2)
    .join("");

  const staffDisplayName = staffProfile.fullName.trim()
    ? `Ms. ${staffProfile.fullName.trim().split(/\s+/)[0]}`
    : "Staff Member";

  // Upper search
  const handleHeaderSearch = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const query = headerSearch.trim();

    if (query) {
      router.push(
        `/staff/students?search=${encodeURIComponent(query)}`
      );
    } else {
      router.push("/staff/students");
    }
  };

  // Open profile
  const openProfileModal = () => {
    setProfileForm({ ...staffProfile });
    setProfileSaved(false);
    setShowProfileModal(true);
  };

  // Close profile without saving
  const closeProfileModal = () => {
    setProfileForm({ ...staffProfile });
    setShowProfileModal(false);
  };

  // Save profile locally
  const handleSaveProfile = (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setStaffProfile({ ...profileForm });
    setProfileSaved(true);
    setShowProfileModal(false);
  };

  const handleLogout = async () => {
  if (isLoggingOut) return;

  setIsLoggingOut(true);
  try {
    setShowLogoutModal(false);
    await logout(); 
  } finally {
    setIsLoggingOut(false);
  }
};

  return (
    <div className="flex min-h-screen bg-[#F5F8F7] font-sans text-[#374151]">

      {/* ================= SIDEBAR ================= */}
      <aside className="sticky top-0 h-screen w-72 shrink-0 bg-[#082F27] p-5 text-white select-none flex flex-col justify-between">
        <div className="flex flex-col justify-between h-full">

          {/* Institute branding */}
          <div className="shrink-0 border-b border-white/15 pb-7 pt-1 px-1">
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
                <p className="mt-1 font-sans text-[11px] font-semibold tracking-widest text-white uppercase">
                  EDUCATIONAL INSTITUTE
                </p>
              </div>
            </div>
          </div>

          {/* Portal label */}
          <div className="shrink-0 mt-7 mb-3 px-4">
            <p className="text-[12px] font-normal tracking-widest text-[rgba(167,243,208,0.6)] uppercase">
              STAFF PORTAL
            </p>
          </div>

          {/* Scrollable middle navigation */}
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <nav className="space-y-2 pb-2">
              {navigation.map((item) => {
                const Icon = item.icon;

                const isActive =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center justify-between rounded-[12px] px-4 py-3.5 text-[14px] transition-colors ${
                      isActive
                        ? "bg-[#187055] font-semibold text-white rounded-[12px]"
                        : "font-normal text-[rgba(236,253,245,0.85)] hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <Icon className="w-5 h-5 shrink-0" />
                      <span>{item.name}</span>
                    </div>

                    {isActive && (
                      <ChevronRight className="w-4 h-4 shrink-0 text-white" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* ================= SIDEBAR BOTTOM ================= */}
          <div className="shrink-0 pt-4 border-t border-white/15 space-y-2.5">

            {/* Logout button */}
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="group flex w-full items-center gap-3 rounded-[12px] border border-white/15 px-4 py-3.5 text-left text-[14px] font-semibold text-[rgba(236,253,245,0.85)] transition-colors duration-200 hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-400 focus-visible:text-red-400"
            >
              <LogOut className="w-5 h-5 shrink-0 transition-colors group-hover:text-red-400" />
              <span>Logout</span>
            </button>

            {/* Staff profile button */}
            <button
              type="button"
              onClick={openProfileModal}
              className="flex w-full items-center justify-between rounded-[12px] border border-white/10 bg-white/5 p-3 text-left transition-colors hover:bg-white/10"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#187055] text-[12px] font-semibold text-white">
                  {staffInitials || "MD"}
                </div>

                <div className="min-w-0">
                  <p className="truncate text-[14px] font-semibold text-white leading-tight">
                    {staffDisplayName}
                  </p>

                  <p className="text-[12px] font-medium text-emerald-200/70">
                    Class Teacher
                  </p>
                </div>
              </div>

              <ChevronDown className="w-4 h-4 shrink-0 text-emerald-200/60" />
            </button>
          </div>
        </div>
      </aside>

      {/* ================= MAIN AREA ================= */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Top header */}
        <header className="flex min-h-[96px] items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white px-6 lg:px-10">

          {/* Search bar */}
          <form
            onSubmit={handleHeaderSearch}
            className="flex w-full max-w-[512px] items-center gap-3 rounded-[12px] bg-[#F5F8F7] px-4 py-3"
          >
            <Search className="w-5 h-5 shrink-0 text-[#9CA3AF]" />

            <input
              type="text"
              value={headerSearch}
              onChange={(event) =>
                setHeaderSearch(event.target.value)
              }
              placeholder="Search students..."
              aria-label="Search students"
              className="w-full bg-transparent text-[14px] text-[#374151] outline-none placeholder:text-[#9CA3AF]"
            />

            {headerSearch && (
              <button
                type="button"
                onClick={() => {
                  setHeaderSearch("");
                  router.push("/staff/students");
                }}
                aria-label="Clear header search"
                className="text-[#9CA3AF] hover:text-[#082F27]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </form>

          {/* Right header */}
          <div className="flex shrink-0 items-center gap-5">

            {/* Notification */}
            <Link
              href="/staff/communication?tab=notifications"
              aria-label={unreadNotificationCount > 0
                ? `Notifications, ${unreadNotificationCount} unread`
                : 'Notifications'}
              className="relative rounded-[12px] bg-[#F5F8F7] p-3 text-[#082F27] transition-colors hover:bg-[#E8F0EC] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-[#187055]/40"
            >
              <Bell className="w-5 h-5 text-[#082F27]" />

              {unreadNotificationCount > 0 && (
                <span aria-hidden="true" className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EF4444] px-1 text-[11px] font-semibold text-white">
                  {unreadNotificationCount > 99 ? '99+' : unreadNotificationCount}
                </span>
              )}
            </Link>

            {/* Header profile */}
            <button
              type="button"
              onClick={openProfileModal}
              className="flex items-center gap-3 text-left"
            >
              <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-[#187055] text-[14px] font-semibold text-white">
                {staffInitials || "MD"}
              </div>

              <div className="hidden sm:block">
                <p className="text-[14px] font-semibold text-[#082F27]">
                  {staffDisplayName}
                </p>

                <p className="text-[12px] font-medium text-[#6B7280]">
                  Staff Member
                </p>
              </div>

              <UserRound className="hidden w-4 h-4 text-[#9CA3AF] lg:block" />
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 bg-[#F5F8F7] py-10 px-6 lg:px-10">
          <div className="max-w-[1280px] mx-auto w-full">
            {children}
          </div>
        </main>
      </div>

      {/* ================= LOGOUT MODAL ================= */}
      {showLogoutModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#082F27]/75 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!isLoggingOut) {
              setShowLogoutModal(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            aria-describedby="logout-description"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-[537px] rounded-[22px] bg-white px-9 py-9 shadow-2xl"
          >

            {/* Icon */}
            <div className="mx-auto flex h-[73px] w-[73px] items-center justify-center rounded-[20px] bg-[#FCECEC]">
              <LogOut
                size={28}
                className="text-[#D93636]"
              />
            </div>

            {/* Title */}
            <h2
              id="logout-title"
              className="mt-7 text-center text-[28px] font-semibold text-[#1D2925]"
            >
              Log out of your account?
            </h2>

            {/* Description */}
            <p
              id="logout-description"
              className="mt-1 text-center text-[14px] text-[#788781]"
            >
              You will need to sign in again to access the staff portal.
            </p>

            {/* Divider */}
            <div className="mt-7 border-t border-[#D9E2DE]" />

            {/* Buttons */}
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => setShowLogoutModal(false)}
                className="h-14 w-[163px] rounded-[14px] border border-[#B7D0C6] bg-white text-[16px] font-semibold text-[#086046] hover:bg-[#F5F8F7] disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="h-14 w-[163px] rounded-[14px] bg-[#187055] text-[16px] font-semibold text-white hover:bg-[#145C46] disabled:opacity-50"
              >
                {isLoggingOut
                  ? "Logging out..."
                  : "Yes, log out"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= STAFF PROFILE MODAL ================= */}
      {showProfileModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#082F27]/75 p-4 backdrop-blur-sm"
          onClick={closeProfileModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="staff-profile-title"
            onClick={(event) => event.stopPropagation()}
            className="my-auto w-full max-w-[775px] rounded-[22px] bg-white p-7 shadow-2xl sm:p-9"
          >

            {/* Modal header */}
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold tracking-[0.2em] text-[#187055]">
                  MY ACCOUNT
                </p>

                <h2
                  id="staff-profile-title"
                  className="mt-4 text-[28px] font-semibold text-[#1D2925]"
                >
                  Staff profile
                </h2>
              </div>

              <button
                type="button"
                onClick={closeProfileModal}
                aria-label="Close staff profile"
                className="rounded-xl bg-[#F0F6F3] p-3 text-[#082F27] hover:bg-[#E2EEE8]"
              >
                <X size={24} />
              </button>
            </div>

            <div className="my-7 border-t border-[#D9E2DE]" />

            {/* Profile summary */}
            <div className="flex items-center gap-4 rounded-2xl bg-[#F0F7F3] p-5">
              <div className="flex h-[60px] w-[60px] shrink-0 items-center justify-center rounded-2xl bg-[#187055] text-xl font-semibold text-white">
                {profileForm.fullName
                  .trim()
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((part) => part[0].toUpperCase())
                  .slice(0, 2)
                  .join("") || "DF"}
              </div>

              <div>
                <p className="font-semibold text-[#1D2925]">
                  {profileForm.fullName || "Staff Member"}
                </p>

                <p className="mt-1 text-xs text-[#788781]">
                  Class Teacher · Bright Beginners
                </p>
              </div>
            </div>

            {/* Profile form */}
            <form
              onSubmit={handleSaveProfile}
              className="mt-7 space-y-5"
            >
              {/* Full name and phone */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="staff-full-name"
                    className="mb-2 block text-sm font-semibold text-[#1D2925]"
                  >
                    Full name
                  </label>

                  <input
                    id="staff-full-name"
                    type="text"
                    required
                    value={profileForm.fullName}
                    onChange={(event) =>
                      setProfileForm((previous) => ({
                        ...previous,
                        fullName: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBDCD4] px-4 py-4 text-sm font-medium text-[#1D2925] outline-none focus:border-[#187055]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="staff-phone"
                    className="mb-2 block text-sm font-semibold text-[#1D2925]"
                  >
                    Phone
                  </label>

                  <input
                    id="staff-phone"
                    type="tel"
                    required
                    value={profileForm.phone}
                    onChange={(event) =>
                      setProfileForm((previous) => ({
                        ...previous,
                        phone: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-[#CBDCD4] px-4 py-4 text-sm font-medium text-[#1D2925] outline-none focus:border-[#187055]"
                  />
                </div>
              </div>

              {/* Email */}
              <div>
                <label
                  htmlFor="staff-email"
                  className="mb-2 block text-sm font-semibold text-[#1D2925]"
                >
                  Email address
                </label>

                <input
                  id="staff-email"
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(event) =>
                    setProfileForm((previous) => ({
                      ...previous,
                      email: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#CBDCD4] px-4 py-4 text-sm font-medium text-[#1D2925] outline-none focus:border-[#187055]"
                />
              </div>

              {/* Notification preference */}
              <div>
                <label
                  htmlFor="staff-notifications"
                  className="mb-2 block text-sm font-semibold text-[#1D2925]"
                >
                  Notification preference
                </label>

                <select
                  id="staff-notifications"
                  value={profileForm.notificationPreference}
                  onChange={(event) =>
                    setProfileForm((previous) => ({
                      ...previous,
                      notificationPreference: event.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-[#CBDCD4] bg-white px-4 py-4 text-sm font-medium text-[#1D2925] outline-none focus:border-[#187055]"
                >
                  <option value="Email and system notifications">
                    Email and system notifications
                  </option>
                  <option value="Email notifications only">
                    Email notifications only
                  </option>
                  <option value="System notifications only">
                    System notifications only
                  </option>
                  <option value="No notifications">
                    No notifications
                  </option>
                </select>
              </div>

              {/* Footer buttons */}
              <div className="flex flex-wrap justify-end gap-3 border-t border-[#D9E2DE] pt-6">
                <button
                  type="button"
                  onClick={closeProfileModal}
                  className="rounded-xl border border-[#B7D0C6] px-6 py-4 font-semibold text-[#086046] hover:bg-[#F5F8F7]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-xl bg-[#187055] px-6 py-4 font-semibold text-white hover:bg-[#145C46]"
                >
                  Save profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
