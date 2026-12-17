import Link from 'next/link';
import {
  AlertTriangle,
  CalendarCheck,
  Droplet,
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  ShieldPlus,
  UserRound,
} from 'lucide-react';
import { getMyChildren } from '@/actions/children';

// Mock data: there are no attendance or progress tables yet
const attendance = { present: 42, absent: 3, rate: 93 };

const progress = [
  { subject: 'English', level: 'Developing well', score: 78, color: 'bg-[#0C4A35]' },
  { subject: 'Mathematics', level: 'Excellent', score: 90, color: 'bg-[#D28A20]' },
  { subject: 'Environmental Studies', level: 'Developing well', score: 74, color: 'bg-[#4E7D9A]' },
  { subject: 'General Knowledge', level: 'Good', score: 82, color: 'bg-[#A03C3C]' },
  { subject: 'Art and Craft', level: 'Excellent', score: 95, color: 'bg-[#7D4E9A]' },
];

function calcAge(dob: string) {
  const b = new Date(dob);
  const now = new Date();
  let months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
  if (now.getDate() < b.getDate()) months -= 1;
  return `${Math.floor(months / 12)} years ${months % 12} months`;
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-[#E5E7EB] py-2.5 text-[14px] last:border-0">
      <span className="text-[#6B7280]">{label}</span>
      <span className="text-right font-semibold text-[#111827]">{value}</span>
    </div>
  );
}

function Card({ title, icon: Icon, children }: { title: string; icon: React.ElementType; children: React.ReactNode }) {
  return (
    <section className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-[12px] bg-[#F5F8F7] text-[#187055]">
          <Icon className="h-4 w-4" />
        </div>
        <h3 className="text-[16px] font-semibold text-[#111827]">{title}</h3>
      </div>
      {children}
    </section>
  );
}

export default async function ChildProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string }>;
}) {
  const { child: childId } = await searchParams;
  const children = await getMyChildren();

  if (children.length === 0) {
    return (
      <div className="space-y-6 font-sans text-[#374151]">
        <div>
          <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">Child profile</h2>
        </div>
        <div className="rounded-[16px] border border-dashed border-[#B8D3C8] bg-white p-5 text-center text-[14px] text-[#6B7280]">
          No child is linked to your account yet. Please contact the administration desk.
        </div>
      </div>
    );
  }

  const row = children.find((c) => c.id === childId) ?? children[0];

  const child = {
    firstName: row.first_name,
    lastName: row.last_name,
    admissionNumber: row.admission_number,
    dateOfBirth: row.date_of_birth,
    age: calcAge(row.date_of_birth),
    gender: row.gender,
    className: row.classes?.name ?? 'Not assigned',
    classTeacher: row.classes?.teacher?.full_name ?? 'Not assigned',
    room: row.classes?.room_number ?? '—',
    status: row.status,
    bloodGroup: row.blood_group ?? 'Not provided',
    allergies: row.allergies ?? '',
    emergencyContact: row.emergency_contact,
    guardian: {
      name: row.parent?.full_name ?? '—',
      phone: row.parent?.phone ?? '—',
      email: row.parent?.email ?? '—',
    },
  };

  const initials = `${child.firstName[0] ?? ''}${child.lastName[0] ?? ''}`;
  const formattedDob = new Date(child.dateOfBirth).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      {/* Heading */}
      <div>
        <h2 className="text-3xl font-semibold text-[#082F27] tracking-tight">Child profile</h2>
        <p className="mt-1 text-[14px] text-[#6B7280]">View your child&apos;s details, health information and progress.</p>
      </div>

      {/* Child switcher (only when a parent has more than one child) */}
      {children.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {children.map((c) => (
            <Link
              key={c.id}
              href={`/parent/child-profile?child=${c.id}`}
              className={`rounded-[12px] px-4 py-2 text-[14px] font-semibold transition-colors ${
                c.id === row.id
                  ? 'bg-[#187055] text-white'
                  : 'bg-white border border-[#B8D3C8] text-[#082F27] hover:bg-[#F5F8F7]'
              }`}
            >
              {c.first_name}
            </Link>
          ))}
        </div>
      )}

      {/* Profile header */}
      <section className="flex flex-col gap-5 rounded-[16px] bg-[#082F27] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[#E5A93C] text-2xl font-extrabold text-slate-900">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-extrabold tracking-tight">
              {child.firstName} {child.lastName}
            </h3>
            <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              {child.status}
            </span>
          </div>
          <p className="mt-1 text-xs text-emerald-100/80">
            Admission No: <span className="font-semibold text-white">{child.admissionNumber}</span>
          </p>
          <p className="mt-0.5 text-xs text-emerald-100/80">
            {child.className} · {child.room} · {child.age}
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
        >
          <Pencil className="h-3.5 w-3.5" />
          Request update
        </button>
      </section>

      {/* Allergy alert */}
      {child.allergies && (
        <div className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            <strong>Allergy notice:</strong> {child.allergies}. Our staff have been informed.
          </span>
        </div>
      )}

      {/* Info cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Personal information" icon={UserRound}>
          <InfoRow label="Full name" value={`${child.firstName} ${child.lastName}`} />
          <InfoRow label="Date of birth" value={formattedDob} />
          <InfoRow label="Gender" value={child.gender} />
          <InfoRow label="Admission number" value={child.admissionNumber} />
        </Card>

        <Card title="Class details" icon={GraduationCap}>
          <InfoRow label="Class" value={child.className} />
          <InfoRow label="Class teacher" value={child.classTeacher} />
          <InfoRow label="Room" value={child.room} />
          <InfoRow label="Status" value={child.status} />
        </Card>

        <Card title="Health information" icon={ShieldPlus}>
          <div className="mb-1 flex items-center gap-2 border-b border-slate-50 pb-2.5 text-xs">
            <Droplet className="h-3.5 w-3.5 text-red-500" />
            <span className="text-slate-500">Blood group</span>
            <span className="ml-auto font-semibold text-slate-900">{child.bloodGroup}</span>
          </div>
          <InfoRow label="Allergies" value={child.allergies || 'None recorded'} />
        </Card>

        <Card title="Guardian & emergency contact" icon={Phone}>
          <InfoRow label="Guardian" value={child.guardian.name} />
          <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-slate-500"><Phone className="h-3.5 w-3.5" />Phone</span>
            <span className="font-semibold">{child.guardian.phone}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-slate-50 py-2.5 text-xs">
            <span className="flex items-center gap-1.5 text-slate-500"><Mail className="h-3.5 w-3.5" />Email</span>
            <span className="font-semibold">{child.guardian.email}</span>
          </div>
          <InfoRow label="Emergency contact" value={child.emergencyContact} />
        </Card>
      </div>

      {/* Attendance + progress (mock data for now) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Attendance this term" icon={CalendarCheck}>
          <div className="text-4xl font-semibold text-[#187055]">{attendance.rate}%</div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#F5F8F7]">
            <div className="h-full rounded-full bg-[#187055]" style={{ width: `${attendance.rate}%` }} />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 text-center text-[12px] font-medium">
            <div className="rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF] p-3">
              <div className="text-lg font-semibold text-[#187055]">{attendance.present}</div>
              <div className="text-[#6B7280]">Days present</div>
            </div>
            <div className="rounded-[12px] bg-red-50 border border-red-200 p-3">
              <div className="text-lg font-semibold text-[#EF4444]">{attendance.absent}</div>
              <div className="text-[#6B7280]">Days absent</div>
            </div>
          </div>
        </Card>

        <div className="lg:col-span-2">
          <Card title="Learning progress" icon={GraduationCap}>
            <div className="space-y-4">
              {progress.map((p) => (
                <div key={p.subject}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900">{p.subject}</span>
                    <span className="text-slate-400">{p.level}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${p.color}`} style={{ width: `${p.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}