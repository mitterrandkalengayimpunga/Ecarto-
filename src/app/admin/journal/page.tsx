import { ListeJournal } from "@/components/admin/journal";
import { EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerJournal } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ACTIONS } from "@/lib/admin/abonnement";
import { boutonPrincipal, champ } from "@/components/admin/styles";
import { Search, ScrollText, SlidersHorizontal } from "lucide-react";
import { nombreDe } from "@/lib/formats";

export const metadata = { title: "Journal · Admin" };

const premier = (v: string | string[] | undefined) => ((Array.isArray(v) ? v[0] : v) ?? "").trim();
const sansAccents = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default async function Journal({ searchParams }: PageProps<"/admin/journal">) {
  await exigerAdmin();
  const sp = await searchParams;
  const action = premier(sp.action) in LIBELLES_ACTIONS ? premier(sp.action) : "";
  const q = premier(sp.q).slice(0, 100);
  const tout = await chargerJournal();
  const lignes = tout.filter(
    (l) => (!action || l.action === action) && (!q || sansAccents(`${l.entreprise ?? ""} ${l.admin} ${JSON.stringify(l.details)}`).includes(sansAccents(q))),
  );

  return (
    <div className="flex flex-col gap-6">
      <EnTetePage surtitre="Contrôle" titre="Journal" description="Chaque action admin, avec qui, quand et quoi. Ce journal ne se modifie ni ne s’efface." />

      <form method="get" className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_13rem_auto]">
        <label className="relative">
          <span className="sr-only">Rechercher</span>
          <Search size={16} strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden />
          <input type="search" name="q" defaultValue={q} placeholder="Entreprise, référence, admin…" className={`${champ} w-full pl-9`} />
        </label>
        <label>
          <span className="sr-only">Action</span>
          <select name="action" defaultValue={action} className={`${champ} w-full`}>
            <option value="">Toutes les actions</option>
            {Object.entries(LIBELLES_ACTIONS).map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className={boutonPrincipal}>
          <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
          Filtrer
        </button>
      </form>

      <Section titre={`${nombreDe(lignes.length, "action")}${tout.length === 500 ? " (500 dernières)" : ""}`} description="Les plus récentes en premier">
        {lignes.length ? (
          <ListeJournal lignes={lignes} />
        ) : (
          <EtatVide
            Icone={ScrollText}
            texte={tout.length ? "Aucune action ne correspond à ces filtres." : "Aucune action admin pour l’instant : activations, prolongations, changements de plan et suspensions s’inscriront ici."}
            lien={tout.length ? { href: "/admin/journal", libelle: "Effacer les filtres" } : undefined}
          />
        )}
      </Section>
    </div>
  );
}
