import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, Search } from "lucide-react";
import { BadgeEtat, EnTetePage, EtatVide } from "@/components/admin/ui";
import { chargerClients } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ETAT, date, depuis, dollars, nomPlan, type EtatAbonnement, instant } from "@/lib/admin/abonnement";
import { TRIS, filtrer, lienListe, lireFiltres } from "@/lib/admin/filtres";

export const metadata = { title: "Entreprises · Admin" };

const PAR_PAGE = 25;
const champ =
  "min-h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-marque focus:ring-2 focus:ring-marque/20 focus:outline-none";

export default async function Entreprises({ searchParams }: PageProps<"/admin/entreprises">) {
  await exigerAdmin();
  const f = lireFiltres(await searchParams);
  const tous = await chargerClients();
  const lignes = filtrer(tous, f);
  const pages = Math.max(1, Math.ceil(lignes.length / PAR_PAGE));
  const page = Math.min(f.page, pages);
  const visibles = lignes.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const maintenant = instant();
  const filtre = Boolean(f.q || f.etat || f.plan);
  const exportHref = lienListe({ ...f, page: 1 }, {}, "/admin/entreprises/export");

  return (
    <div className="flex flex-col gap-5">
      <EnTetePage titre="Entreprises" description={`${tous.length} entreprise${tous.length > 1 ? "s" : ""} cliente${tous.length > 1 ? "s" : ""}.`}>
        <a
          href={exportHref}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          <Download size={18} strokeWidth={1.75} aria-hidden />
          Exporter (CSV)
        </a>
      </EnTetePage>

      <form method="get" className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 sm:grid-cols-[1fr_auto_auto_auto_auto]">
        <label className="relative">
          <span className="sr-only">Rechercher</span>
          <Search size={18} strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden />
          <input type="search" name="q" defaultValue={f.q} placeholder="Nom, e-mail, téléphone, RCCM" className={`${champ} w-full pl-9`} />
        </label>
        <label>
          <span className="sr-only">État</span>
          <select name="etat" defaultValue={f.etat} className={`${champ} w-full`}>
            <option value="">Tous les états</option>
            {(Object.keys(LIBELLES_ETAT) as EtatAbonnement[]).map((e) => (
              <option key={e} value={e}>
                {LIBELLES_ETAT[e]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Plan</span>
          <select name="plan" defaultValue={f.plan} className={`${champ} w-full`}>
            <option value="">Tous les plans</option>
            <option value="station">{nomPlan("station")}</option>
            <option value="reseau">{nomPlan("reseau")}</option>
          </select>
        </label>
        <label>
          <span className="sr-only">Trier par</span>
          <select name="tri" defaultValue={f.tri} className={`${champ} w-full`}>
            {Object.entries(TRIS).map(([v, l]) => (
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

      {!tous.length ? (
        <EtatVide
          texte="Aucune entreprise cliente pour l'instant. Elles apparaissent ici dès qu'une demande d'inscription est acceptée."
          lien={{ href: "/administration", libelle: "Voir les demandes d'inscription" }}
        />
      ) : !lignes.length ? (
        <EtatVide texte="Aucune entreprise ne correspond à cette recherche." lien={{ href: "/admin/entreprises", libelle: "Effacer les filtres" }} />
      ) : (
        <>
          {/* Ordinateur : tableau */}
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Entreprise</th>
                  <th className="px-4 py-2.5 font-medium">État</th>
                  <th className="px-4 py-2.5 font-medium">Plan</th>
                  <th className="px-4 py-2.5 text-right font-medium">Stations</th>
                  <th className="px-4 py-2.5 text-right font-medium">Mensuel</th>
                  <th className="px-4 py-2.5 font-medium">Fin</th>
                  <th className="px-4 py-2.5 font-medium">Activité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="max-w-64 px-4 py-2.5">
                      <Link href={`/admin/entreprises/${c.id}`} className="block truncate font-medium text-slate-900 hover:underline">
                        {c.nom}
                      </Link>
                      <span className="block truncate text-xs text-slate-500">{c.email ?? c.telephone ?? "—"}</span>
                    </td>
                    <td className="px-4 py-2.5">
                      <BadgeEtat etat={c.etat} />
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{nomPlan(c.plan)}</td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums">{c.stations}</td>
                    <td className="px-4 py-2.5 text-right text-slate-700 tabular-nums">{dollars(c.montantMensuelUsd)}</td>
                    <td className="px-4 py-2.5 text-slate-700 tabular-nums">{date(c.fin)}</td>
                    <td className="px-4 py-2.5 text-slate-600">{depuis(c.derniereActivite ?? c.derniereConnexion, maintenant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Téléphone : cartes */}
          <ul className="flex flex-col gap-2 md:hidden">
            {visibles.map((c) => (
              <li key={c.id}>
                <Link href={`/admin/entreprises/${c.id}`} className="block rounded-xl border border-slate-200 bg-white p-3 active:bg-slate-50">
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 truncate font-medium text-slate-900">{c.nom}</span>
                    <BadgeEtat etat={c.etat} />
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">{c.email ?? c.telephone ?? "—"}</p>
                  <dl className="mt-2 grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <dt className="text-slate-500">Stations</dt>
                      <dd className="text-slate-800 tabular-nums">{c.stations}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Mensuel</dt>
                      <dd className="text-slate-800 tabular-nums">{dollars(c.montantMensuelUsd)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Fin</dt>
                      <dd className="text-slate-800 tabular-nums">{date(c.fin)}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>

          <nav className="flex items-center justify-between gap-3 text-sm text-slate-600" aria-label="Pagination">
            <span className="tabular-nums">
              {(page - 1) * PAR_PAGE + 1}–{Math.min(page * PAR_PAGE, lignes.length)} sur {lignes.length}
              {filtre ? " (filtré)" : ""}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={lienListe(f, { page: page - 1 })} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 hover:bg-slate-50">
                  <ChevronLeft size={18} strokeWidth={1.75} aria-hidden /> Précédent
                </Link>
              )}
              {page < pages && (
                <Link href={lienListe(f, { page: page + 1 })} className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 hover:bg-slate-50">
                  Suivant <ChevronRight size={18} strokeWidth={1.75} aria-hidden />
                </Link>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
