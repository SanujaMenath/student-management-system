import Link from 'next/link';
import {
  AlertTriangle,
  CalendarCheck,
  Droplet,
  GraduationCap,
  Mail,
  Phone,
  ShieldPlus,
  UserRound,
} from 'lucide-react';
import { getMyChildProgress, getMyChildren, type ChildProgressRecord } from '@/actions/children';
import { getChildPhotoUrl } from '@/actions/child-profile';
import ChildPhotoUploader from '@/components/parent/child-photo-uploader';
import RequestUpdateButton from '@/components/parent/request-update-button';

// The five learning areas teachers record progress against (see staff.ts)
const LEARNING_AREAS = [
  'Language and literacy',
  'Numeracy',
  'Creative activities',
  'Social development',
  'Physical development',
];

// The three progress levels teachers can choose. The bar length is a visual
// guide for the level, not a numeric score.
const LEVEL_STYLES: Record<string, { width: number; bar: string; badge: string }> = {
  'Excellent progress': {
    width: 100,
    bar: 'bg-[#187055]',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  'Developing well': {
    width: 70,
    bar: 'bg-[#D28A20]',
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  'Needs reading support': {
    width: 40,
    bar: 'bg-[#A03C3C]',
    badge: 'bg-red-50 text-red-600 border-red-200',
  },
};

const NO_ALLERGY_WORDS = ['none', 'n/a', 'na', 'no', 'nil', '-', 'none recorded'];

function calcAge(dob: string) {
  const b = new Date(dob);
  const now = new Date();
  let months = (now.getFullYear() - b.getFullYear()) * 12 + (now.getMonth() - b.getMonth());
  if (now.getDate() < b.getDate()) months -= 1;
  return `${Math.floor(months / 12)} years ${months % 12} months`;
}

// A new account gets the placeholder name "New User" until it is edited.
// Show "Not provided" instead of the placeholder.
function cleanGuardianName(name?: string | null) {
  const n = name?.trim();
  return !n || n.toLowerCase() === 'new user' ? 'Not provided' : n;
}

const fmtDate = (d: string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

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
  const photoUrl = await getChildPhotoUrl(row.id);

  // Real learning progress: keep only the newest record for each learning area
  const progressRows = await getMyChildProgress(row.id);
  const latestByArea = new Map<string, ChildProgressRecord>();
  for (const p of progressRows) {
    if (!latestByArea.has(p.learning_area)) latestByArea.set(p.learning_area, p);
  }
  const extraAreas = [...latestByArea.keys()].filter((a) => !LEARNING_AREAS.includes(a));
  const progressAreas = [...LEARNING_AREAS, ...extraAreas];

  // The database stores text such as "None" when a child has no allergy
  const rawAllergies = (row.allergies ?? '').trim();
  const hasAllergy = rawAllergies !== '' && !NO_ALLERGY_WORDS.includes(rawAllergies.toLowerCase());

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
    allergies: hasAllergy ? rawAllergies : '',
    emergencyContact: row.emergency_contact,
    guardian: {
      name: cleanGuardianName(row.parent?.full_name),
      phone: row.parent?.phone?.trim() || 'Not provided',
      email: row.parent?.email?.trim() || 'Not provided',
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
        <ChildPhotoUploader studentId={row.id} photoUrl={photoUrl} initials={initials} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-2xl font-extrabold tracking-tight">
              {child.firstName} {child.lastName}
            </h3>
            <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-200">
              {child.status}
            </span>
          </div>
        </div>
        <RequestUpdateButton studentId={row.id} childName={child.firstName} />
      </section>

      {/* Allergy alert (only for a real allergy) */}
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
          <InfoRow label="Age" value={child.age} />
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
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] py-2.5 text-[14px]">
            <span className="flex items-center gap-1.5 text-[#6B7280]"><Phone className="h-3.5 w-3.5" />Phone</span>
            <span className="font-semibold text-[#082F27]">{child.guardian.phone}</span>
          </div>
          <div className="flex items-center justify-between gap-4 border-b border-[#E5E7EB] py-2.5 text-[14px]">
            <span className="flex items-center gap-1.5 text-[#6B7280]"><Mail className="h-3.5 w-3.5" />Email</span>
            <span className="font-semibold text-[#082F27]">{child.guardian.email}</span>
          </div>
          <InfoRow label="Emergency contact" value={child.emergencyContact} />
        </Card>
      </div>

      {/* Attendance + progress */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* There is no attendance table yet, so no fake numbers are shown */}
        <Card title="Attendance this term" icon={CalendarCheck}>
          <div className="rounded-[12px] border border-dashed border-[#B8D3C8] bg-[#F5F8F7] p-4 text-center text-[14px] text-[#6B7280]">
            Attendance records will appear here once daily attendance is recorded.
          </div>
        </Card>

        <div className="lg:col-span-2">
          <Card title="Learning progress" icon={GraduationCap}>
            <div className="space-y-4">
              {progressAreas.map((area) => {
                const record = latestByArea.get(area);
                const style = record ? LEVEL_STYLES[record.progress_level] : undefined;
                return (
                  <div key={area}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                      <span className="font-semibold text-slate-900">{area}</span>
                      {record ? (
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            style?.badge ?? 'bg-slate-50 text-slate-600 border-slate-200'
                          }`}
                        >
                          {record.progress_level}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not assessed yet</span>
                      )}
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${style?.bar ?? 'bg-slate-300'}`}
                        style={{ width: `${record ? style?.width ?? 50 : 0}%` }}
                      />
                    </div>
                    {record && (
                      <p className="mt-1.5 text-[12px] text-[#6B7280]">
                        {record.teacher_note ? `“${record.teacher_note}” · ` : ''}
                        Updated {fmtDate(record.recorded_at)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}