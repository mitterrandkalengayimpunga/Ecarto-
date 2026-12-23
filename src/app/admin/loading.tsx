// Squelettes pendant le chargement (mêmes formes que la page attendue).
export default function Chargement() {
  const bloc = "rounded-xl border border-slate-200/80 bg-white";
  return (
    <div className="flex animate-pulse flex-col gap-6 lg:gap-8" aria-busy="true" aria-label="Chargement">
      <div className="flex flex-col gap-2">
        <div className="h-3.5 w-24 rounded bg-slate-200" />
        <div className="h-7 w-56 rounded bg-slate-200" />
      </div>
      <div className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${bloc} flex h-32 flex-col justify-between p-5`}>
            <div className="h-3 w-24 rounded bg-slate-100" />
            <div className="h-7 w-16 rounded bg-slate-100" />
            <div className="h-3 w-32 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:gap-8">
        <div className={`${bloc} h-72`} />
        <div className={`${bloc} h-72`} />
      </div>
    </div>
  );
}
