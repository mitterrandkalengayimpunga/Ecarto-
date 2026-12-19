// Squelettes pendant le chargement.
export default function Chargement() {
  return (
    <div className="flex animate-pulse flex-col gap-6" aria-busy="true" aria-label="Chargement">
      <div className="h-7 w-48 rounded bg-slate-200" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white" />
        ))}
      </div>
      <div className="h-56 rounded-xl border border-slate-200 bg-white" />
    </div>
  );
}
