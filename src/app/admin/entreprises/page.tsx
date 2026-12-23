import Link from "next/link";
import { Building2, ChevronLeft, ChevronRight, Download, Search, SlidersHorizontal } from "lucide-react";
import { BadgeEtat, EnTetePage, EtatVide, Initiales } from "@/components/admin/ui";
import { boutonPrincipal, boutonSecondaire, champ, enteteTableau } from "@/components/admin/styles";
import { chargerClients } from "@/lib/admin/donnees";
import { exigerAdmin } from "@/lib/admin/porte";
import { LIBELLES_ETAT, date, depuis, dollars, instant, nomPlan, type EtatAbonnement } from "@/lib/admin/abonnement";
import { TRIS, filtrer, lienListe, lireFiltres } from "@/lib/admin/filtres";
import { nombreDe } from "@/lib/formats";

export const metadata = { title: "Entreprises · Admin" };

const PAR_PAGE = 25;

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
    <div className="flex flex-col gap-6">
      <EnTetePage
        surtitre="Clients"
        titre="Entreprises"
        description={`${nombreDe(tous.length, "entreprise cliente", "entreprises clientes")}, avec leur abonnement et leur activité.`}
      >
        <a href={exportHref} className={boutonSecondaire}>
          <Download size={16} strokeWidth={1.75} aria-hidden />
          Exporter en CSV
        </a>
      </EnTetePage>

      <form method="get" className="grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,1fr)_11rem_10rem_13rem_auto]">
        <label className="relative col-span-2 lg:col-span-1">
          <span className="sr-only">Rechercher</span>
          <Search size={16} strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" aria-hidden />
          <input type="search" name="q" defaultValue={f.q} placeholder="Nom, e-mail, téléphone, RCCM…" className={`${champ} w-full pl-9`} />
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
        <button type="submit" className={boutonPrincipal}>
          <SlidersHorizontal size={16} strokeWidth={1.75} aria-hidden />
          Filtrer
        </button>
      </form>

      {!tous.length ? (
        <EtatVide
          Icone={Building2}
          texte="Aucune entreprise cliente pour l’instant. Elles apparaissent ici dès qu’une demande d’inscription est acceptée."
          lien={{ href: "/administration", libelle: "Voir les demandes d’inscription" }}
        />
      ) : !lignes.length ? (
        <EtatVide Icone={Search} texte="Aucune entreprise ne correspond à cette recherche." lien={{ href: "/admin/entreprises", libelle: "Effacer les filtres" }} />
      ) : (
        <>
          {/* Ordinateur : tableau */}
          <div className="hidden overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] md:block">
            <table className="w-full text-sm">
              <thead className={enteteTableau}>
                <tr>
                  <th className="px-5 py-3 font-semibold">Entreprise</th>
                  <th className="px-4 py-3 font-semibold">État</th>
                  <th className="px-4 py-3 font-semibold">Plan</th>
                  <th className="px-4 py-3 text-right font-semibold">Stations</th>
                  <th className="px-4 py-3 text-right font-semibold">Mensuel</th>
                  <th className="px-4 py-3 font-semibold">Échéance</th>
                  <th className="px-5 py-3 font-semibold">Activité</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((c) => (
                  <tr key={c.id} className="group relative hover:bg-slate-50/80">
                    <td className="max-w-72 px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Initiales nom={c.nom} />
                        <div className="min-w-0">
                          <Link
                            href={`/admin/entreprises/${c.id}`}
                            className="block truncate font-medium text-slate-900 after:absolute after:inset-0 group-hover:text-marque"
                          >
                            {c.nom}
                          </Link>
                          <span className="block truncate text-xs text-slate-500">{c.email ?? c.telephone ?? "—"}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <BadgeEtat etat={c.etat} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{nomPlan(c.plan)}</td>
                    <td className="px-4 py-3 text-right text-slate-700 tabular-nums">{c.stations}</td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900 tabular-nums">{dollars(c.montantMensuelUsd)}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-slate-700 tabular-nums">{date(c.fin)}</td>
                    <td className="px-5 py-3 whitespace-nowrap text-slate-500">{depuis(c.derniereActivite ?? c.derniereConnexion, maintenant)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Téléphone : cartes */}
          <ul className="flex flex-col gap-2.5 md:hidden">
            {visibles.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/entreprises/${c.id}`}
                  className="block rounded-xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] active:bg-slate-50"
                >
                  <div className="flex items-center gap-3">
                    <Initiales nom={c.nom} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">{c.nom}</p>
                      <p className="truncate text-xs text-slate-500">{c.email ?? c.telephone ?? "—"}</p>
                    </div>
                    <BadgeEtat etat={c.etat} />
                  </div>
                  <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-xs">
                    <div>
                      <dt className="text-slate-500">Stations</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">{c.stations}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Mensuel</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">{dollars(c.montantMensuelUsd)}</dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Échéance</dt>
                      <dd className="mt-0.5 font-medium text-slate-900 tabular-nums">{date(c.fin)}</dd>
                    </div>
                  </dl>
                </Link>
              </li>
            ))}
          </ul>

          <nav className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600" aria-label="Pagination">
            <span className="tabular-nums">
              {(page - 1) * PAR_PAGE + 1}–{Math.min(page * PAR_PAGE, lignes.length)} sur {lignes.length}
              {filtre ? " (filtré)" : ""}
            </span>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={lienListe(f, { page: page - 1 })} className={boutonSecondaire}>
                  <ChevronLeft size={16} strokeWidth={1.75} aria-hidden /> Précédent
                </Link>
              )}
              {page < pages && (
                <Link href={lienListe(f, { page: page + 1 })} className={boutonSecondaire}>
                  Suivant <ChevronRight size={16} strokeWidth={1.75} aria-hidden />
                </Link>
              )}
            </div>
          </nav>
        </>
      )}
    </div>
  );
}
