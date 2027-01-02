export default function LearningManagementLoading() {
  return (
    <div className="space-y-7 text-slate-900" aria-label="Loading learning management">
      <div>
        <div className="h-9 w-64 animate-pulse rounded-lg bg-slate-200" />
        <div className="mt-2 h-3 w-52 animate-pulse rounded bg-slate-200" />
      </div>

      <div className="space-y-4">
        <div className="flex h-20 items-center justify-between rounded-2xl border border-[#D8E4DF] bg-white p-4">
          <div className="space-y-2">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
          </div>
          <div className="h-7 w-20 animate-pulse rounded-full bg-slate-200" />
        </div>

        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-5"
          >
            <div className="h-14 w-1.5 animate-pulse rounded-full bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
            </div>
            <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
          </div>
        ))}
      </div>
    </div>
  );
}
