export default function ParentFeesLoading() {
  return (
    <div className="space-y-8 font-sans animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-28 rounded bg-[#D8E4DF]" />
        <div className="h-8 w-56 rounded-lg bg-[#D8E4DF]" />
        <div className="h-4 w-80 max-w-full rounded bg-[#E8F0EC]" />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="space-y-3 rounded-[16px] border border-[#D8E4DF] bg-white p-5"
          >
            <div className="h-10 w-10 rounded-[12px] bg-[#E8F0EC]" />
            <div className="h-3 w-28 rounded bg-[#E8F0EC]" />
            <div className="h-7 w-32 rounded bg-[#D8E4DF]" />
          </div>
        ))}
      </div>

      <div className="space-y-4">
        <div className="h-6 w-24 rounded bg-[#D8E4DF]" />
        {[0, 1].map((item) => (
          <div
            key={item}
            className="space-y-4 rounded-[16px] border border-[#D8E4DF] bg-white p-5 sm:p-6"
          >
            <div className="h-5 w-48 rounded bg-[#D8E4DF]" />
            <div className="h-4 w-40 rounded bg-[#E8F0EC]" />
            <div className="grid grid-cols-2 gap-4 sm:max-w-lg">
              {[0, 1, 2, 3].map((cell) => (
                <div key={cell} className="space-y-2">
                  <div className="h-3 w-16 rounded bg-[#E8F0EC]" />
                  <div className="h-4 w-24 rounded bg-[#D8E4DF]" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
