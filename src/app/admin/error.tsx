"use client";

// Ce qui s'est passé, et quoi faire.
export default function ErreurAdmin({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div role="alert" className="flex max-w-xl flex-col gap-3 rounded-xl border border-red-200 bg-white p-5">
      <h1 className="text-base font-semibold text-slate-900">Les données de l&apos;admin n&apos;ont pas pu être chargées</h1>
      <p className="text-sm text-slate-700">
        La base n&apos;a pas répondu ou une erreur s&apos;est produite. Réessayez ; si cela continue, regardez les
        journaux de Vercel{error.digest ? ` (code ${error.digest})` : ""}.
      </p>
      <button type="button" onClick={reset} className="w-fit min-h-10 rounded-lg bg-marque px-4 text-sm font-semibold text-white">
        Réessayer
      </button>
    </div>
  );
}
