import { getPortalUserSummary } from '@/actions/auth';
import ChangePasswordCard from '@/components/shared/ChangePasswordCard';

export default async function ParentProfilePage() {
  const profile = await getPortalUserSummary();

  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">PARENT PORTAL</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#082F27]">Profile & settings</h1>
        <p className="mt-1 text-[14px] text-[#6B7280]">Manage your account details and password.</p>
      </div>

      <section className="rounded-[16px] border border-[#D8E4DF] bg-white p-5">
        <h2 className="mb-3 text-[16px] font-semibold text-[#111827]">Account details</h2>
        <dl className="divide-y divide-[#E5E7EB] text-[14px]">
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-[#6B7280]">Full name</dt>
            <dd className="text-right font-medium text-[#111827]">{profile?.fullName || 'Not provided'}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-[#6B7280]">Email</dt>
            <dd className="break-all text-right font-medium text-[#111827]">{profile?.email || 'Not provided'}</dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-[#6B7280]">Phone</dt>
            <dd className="text-right font-medium text-[#111827]">{profile?.phone || 'Not provided'}</dd>
          </div>
        </dl>
      </section>

      <ChangePasswordCard />
    </div>
  );
}
