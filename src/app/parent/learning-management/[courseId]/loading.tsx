export default function CourseMaterialsLoading() {
  return (
    <div className="space-y-7 text-slate-900" aria-label="Loading course materials">
      <div className="h-4 w-28 animate-pulse rounded bg-slate-200" />

      <div className="space-y-4">
        <div>
          <div className="h-6 w-44 animate-pulse rounded-lg bg-slate-200" />
          <div className="mt-2 h-3 w-64 animate-pulse rounded bg-slate-200" />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="h-11 flex-1 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-11 animate-pulse rounded-xl bg-slate-200 sm:w-44" />
        </div>

        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-5"
          >
            <div className="h-10 w-10 animate-pulse rounded-lg bg-slate-200" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-52 max-w-full animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-72 max-w-full animate-pulse rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
