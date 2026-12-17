import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Users,
} from "lucide-react";
import { getStaffStudentsOverview } from "@/actions/staff";

export default async function StaffDashboardPage() {
  const overview = await getStaffStudentsOverview();
  const firstName =
    overview.staffName.trim().split(/\s+/)[0] || "Teacher";

  const totalStudents = overview.students.length;
  const studentsWithProgress = overview.students.filter(
    (student) => overview.progressByStudent[student.id]
  ).length;
  const studentsWithoutProgress = overview.students.filter(
    (student) => !overview.progressByStudent[student.id]
  );
  const followUpStudents = studentsWithoutProgress.slice(0, 5);

  const metrics = [
    {
      label: "My students",
      value: totalStudents,
      detail: "Students in assigned classes",
      icon: Users,
    },
    {
      label: "Progress recorded",
      value: studentsWithProgress,
      detail: "Students with a progress entry",
      icon: CheckCircle2,
    },
    {
      label: "Progress to record",
      value: studentsWithoutProgress.length,
      detail: "Students without a progress entry",
      icon: ClipboardList,
    },
  ];

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-widest text-[#6B7280]">
            TEACHING OVERVIEW
          </p>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight text-[#082F27]">
            Welcome, {firstName}
          </h2>
          <p className="mt-1 text-[14px] text-[#6B7280]">
            Your classroom progress and teaching tasks at a glance.
          </p>
        </div>

        <Link
          href="/staff/students"
          className="inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#187055] px-4 py-2.5 text-[14px] font-semibold text-white transition-colors hover:bg-[#145C46]"
        >
          Open my students
          <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section
        aria-label="Teaching metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-3"
      >
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <article
              key={metric.label}
              className="rounded-[16px] border border-[#D8E4DF] bg-white p-5"
            >
              <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-[12px] font-medium text-[#6B7280]">
                {metric.label}
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#111827]">
                {metric.value}
              </p>
              <p className="mt-1 text-[12px] text-[#6B7280]">
                {metric.detail}
              </p>
            </article>
          );
        })}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <article className="rounded-[16px] border border-[#D8E4DF] bg-white p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">
                LEARNER FOLLOW-UP
              </p>
              <h3 className="mt-0.5 text-[16px] font-semibold text-[#111827]">
                Progress entries to review
              </h3>
            </div>
            <Link
              href="/staff/students"
              className="text-[14px] font-semibold text-[#187055] transition-colors hover:text-[#145C46]"
            >
              View students
            </Link>
          </div>

          {followUpStudents.length > 0 ? (
            <div className="divide-y divide-[#E5E7EB]">
              {followUpStudents.map((student) => {
                const fullName =
                  `${student.first_name} ${student.last_name}`.trim();

                return (
                  <div
                    key={student.id}
                    className="flex items-center justify-between gap-4 px-2 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[12px] font-semibold text-[#187055]">
                        {student.first_name.charAt(0)}
                        {student.last_name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14px] font-semibold text-[#111827]">
                          {fullName}
                        </p>
                        <p className="text-[12px] text-[#6B7280]">
                          {student.classes?.name ?? "Assigned class"}
                        </p>
                      </div>
                    </div>

                    <Link
                      href={`/staff/students?search=${encodeURIComponent(fullName)}`}
                      className="shrink-0 rounded-[10px] border border-[#B8D3C8] px-3 py-2 text-[12px] font-semibold text-[#082F27] transition-colors hover:bg-[#F5F8F7]"
                    >
                      Review
                    </Link>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-[12px] bg-[#F5F8F7] px-4 py-8 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-[#187055]" />
              <p className="mt-2 text-[14px] font-semibold text-[#111827]">
                You’re up to date
              </p>
              <p className="mt-1 text-[12px] text-[#6B7280]">
                Every assigned student has a progress entry.
              </p>
            </div>
          )}

          {studentsWithoutProgress.length > followUpStudents.length && (
            <p className="mt-3 text-[12px] text-[#6B7280]">
              Showing {followUpStudents.length} of{" "}
              {studentsWithoutProgress.length} students.{" "}
              <Link
                href="/staff/students"
                className="font-semibold text-[#187055] hover:text-[#145C46]"
              >
                View all students
              </Link>
            </p>
          )}
        </article>

        <aside className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
          <p className="text-[12px] font-medium uppercase tracking-wider text-[#6B7280]">
            TEACHING TOOLS
          </p>
          <h3 className="mt-0.5 text-[16px] font-semibold text-[#111827]">
            Pick up where you left off
          </h3>

          <div className="mt-4 space-y-3">
            <Link
              href="/staff/students"
              className="flex items-center gap-3 rounded-[12px] border border-[#D8E4DF] p-3 transition-colors hover:bg-[#F5F8F7]"
            >
              <Users className="h-5 w-5 shrink-0 text-[#187055]" />
              <span className="flex-1 text-[14px] font-semibold text-[#374151]">
                Student records
              </span>
              <ArrowRight className="h-4 w-4 text-[#6B7280]" />
            </Link>

            <Link
              href="/staff/learning-materials"
              className="flex items-center gap-3 rounded-[12px] border border-[#D8E4DF] p-3 transition-colors hover:bg-[#F5F8F7]"
            >
              <BookOpenCheck className="h-5 w-5 shrink-0 text-[#187055]" />
              <span className="flex-1 text-[14px] font-semibold text-[#374151]">
                Learning materials
              </span>
              <ArrowRight className="h-4 w-4 text-[#6B7280]" />
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
