import { ClipboardPen } from "lucide-react";

// Grand bouton vers la saisie (pages du pompiste et du chef de site).
// Simple lien <a> : la saisie s'ouvre aussi sans réseau (service worker).
export function LienSaisie({ texte }: { texte: string }) {
  return (
    <a
      href="/saisie"
      className="flex items-center gap-3 rounded-2xl bg-ambre p-4 text-marque shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-ambre/90"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-marque text-white" aria-hidden>
        <ClipboardPen size={20} strokeWidth={1.75} />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold">Saisir</span>
        <span className="block text-sm text-marque/80">{texte}</span>
      </span>
    </a>
  );
}
