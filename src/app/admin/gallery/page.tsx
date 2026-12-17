import { Image as ImageIcon } from 'lucide-react';

export default function AdminGalleryPage() {
  return (
    <div className="space-y-6 font-sans text-[#374151]">
      <div>
        <p className="text-[12px] font-medium tracking-widest uppercase text-[#6B7280]">
          ADMINISTRATOR CONSOLE
        </p>
        <h1 className="text-3xl font-semibold text-[#082F27] tracking-tight mt-1">
          Institute Gallery
        </h1>
        <p className="text-[14px] text-[#6B7280] mt-0.5">
          Manage curated classroom and event photo albums.
        </p>
      </div>

      <div className="bg-white rounded-[16px] border border-dashed border-[#B8D3C8] p-10 text-center space-y-3">
        <div className="w-12 h-12 rounded-[12px] bg-[#F5F8F7] text-[#187055] flex items-center justify-center mx-auto">
          <ImageIcon className="w-6 h-6" />
        </div>
        <h2 className="text-[16px] font-semibold text-[#111827]">
          Gallery Storage Pending Setup
        </h2>
        <p className="text-[14px] text-[#6B7280] max-w-md mx-auto">
          No gallery database table or media bucket has been configured in Supabase migrations yet. Media uploads will appear here once the gallery module schema is provisioned.
        </p>
      </div>
    </div>
  );
}
