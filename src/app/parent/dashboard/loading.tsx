export default function ParentDashboardLoading() {
  return (
    <div className="space-y-8 font-sans animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-[#D8E4DF]" />
          <div className="h-8 w-64 rounded-lg bg-[#D8E4DF]" />
          <div className="h-4 w-80 max-w-full rounded bg-[#E8F0EC]" />
        </div>
        <div className="h-11 w-32 rounded-[12px] bg-[#D8E4DF] shrink-0" />
      </div>

      {/* Enrolled Child Banner Skeleton */}
      <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-[12px] bg-[#E8F0EC] shrink-0" />
          <div className="space-y-2">
            <div className="h-4 w-40 rounded bg-[#D8E4DF]" />
            <div className="h-3.5 w-64 max-w-full rounded bg-[#E8F0EC]" />
          </div>
        </div>
        <div className="h-7 w-32 rounded-full bg-[#E8F0EC] hidden sm:block" />
      </div>

      {/* KPI Stat Cards Skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 space-y-3"
          >
            <div className="w-10 h-10 rounded-[12px] bg-[#E8F0EC]" />
            <div className="h-3 w-24 rounded bg-[#E8F0EC]" />
            <div className="h-7 w-20 rounded bg-[#D8E4DF]" />
            <div className="h-3 w-32 rounded bg-[#E8F0EC]" />
          </div>
        ))}
      </div>

      {/* Middle Row: Attendance + Upcoming Events Skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-white border border-[#D8E4DF] rounded-[16px] p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-3 w-32 rounded bg-[#E8F0EC]" />
              <div className="h-7 w-28 rounded bg-[#D8E4DF]" />
            </div>
            <div className="h-8 w-20 rounded-[12px] bg-[#E8F0EC]" />
          </div>
          <div className="grid grid-cols-5 gap-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF]"
              />
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-3 w-16 rounded bg-[#E8F0EC]" />
              <div className="h-7 w-24 rounded bg-[#D8E4DF]" />
            </div>
            <div className="h-4 w-14 rounded bg-[#E8F0EC]" />
          </div>
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-[12px] bg-[#F5F8F7] border border-[#D8E4DF]"
            />
          ))}
        </div>
      </div>

      {/* Recent Updates Skeleton */}
      <div className="bg-white border border-[#D8E4DF] rounded-[16px] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-3 w-16 rounded bg-[#E8F0EC]" />
            <div className="h-7 w-36 rounded bg-[#D8E4DF]" />
          </div>
          <div className="h-4 w-14 rounded bg-[#E8F0EC]" />
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-[12px] border border-[#D8E4DF] bg-[#F5F8F7]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}