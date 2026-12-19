import { ListeJournal } from "@/components/admin/journal";
import { EnTetePage, EtatVide, Section } from "@/components/admin/ui";
import { chargerJournal } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ACTIONS } from "@/lib/admin/abonnement";

export const metadata = { title: "Journal · Admin" };

const champ =
  "min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-marque focus:ring-2 focus:ring-marque/20 focus:outline-none";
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
    <div className="flex flex-col gap-5">
      <EnTetePage titre="Journal" description="Chaque action admin, avec qui, quand et quoi. Ce journal ne se modifie ni ne s'efface." />

      <form method="get" className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_auto_auto]">
        <label>
          <span className="sr-only">Rechercher</span>
          <input type="search" name="q" defaultValue={q} placeholder="Entreprise, référence, admin" className={`${champ} w-full`} />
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
        <button type="submit" className="min-h-10 rounded-lg bg-marque px-4 text-sm font-semibold text-white hover:bg-marque/90">
          Filtrer
        </button>
      </form>

      <Section titre={`${lignes.length} action${lignes.length > 1 ? "s" : ""}${tout.length === 500 ? " (500 dernières)" : ""}`}>
        {lignes.length ? (
          <ListeJournal lignes={lignes} />
        ) : (
          <EtatVide
            texte={tout.length ? "Aucune action ne correspond à ces filtres." : "Aucune action admin pour l'instant : activations, prolongations, changements de plan et suspensions s'inscriront ici."}
            lien={tout.length ? { href: "/admin/journal", libelle: "Effacer les filtres" } : undefined}
          />
        )}
      </Section>
    </div>
  );
}
