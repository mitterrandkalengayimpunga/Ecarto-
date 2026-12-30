"use client";

import { BoutonInstallation } from "@/components/application/installation";
import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CloudOff, LogOut, RefreshCw, UserRoundCog, Wifi } from "lucide-react";
import { Logo } from "@/components/logo";
import { boutonPrincipal, boutonSecondaire } from "@/components/styles";
import { changerDePompiste, seDeconnecter } from "@/app/actions/auth";
import { abandonner, demarrer, oublierCopie, synchroniser, useTerrain, type EtatTerrain } from "@/lib/terrain/magasin";
import { LIBELLES_TERRAIN } from "@/lib/terrain/libelles";
import { SaisieChef } from "./chef";
import { SaisieVendeur } from "./vendeur";

const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Kinshasa" });

// Écran de saisie du terrain (pompiste, chef de site), utilisable sans réseau.
// La page elle-même ne contient aucune donnée : tout vient de la copie
// locale du téléphone ou de Supabase (RLS), après l'ouverture.
export function EcranSaisie() {
  const t = useTerrain();
  useEffect(() => {
    void demarrer();
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-4 pt-4 pb-28">
      <header className="flex items-center justify-between gap-3">
        <Link href="/" aria-label="Ecarto, accueil">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <EtatReseau t={t} />
          <BoutonInstallation />
          {t.donnees && <Deconnexion enLigne={t.enLigne} />}
        </div>
      </header>
      {t.donnees && (
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-slate-950">Saisie</h1>
            <p className="truncate text-sm text-slate-500">
              {t.donnees.membre.nom_complet} · {LIBELLES_TERRAIN[t.donnees.membre.role] ?? ""}
              {t.donnees.stationNom ? ` · ${t.donnees.stationNom}` : ""}
            </p>
          </div>
          <Link href={t.donnees.membre.role === "chef_site" ? "/ma-station" : "/mon-service"} className={`${boutonSecondaire} shrink-0`}>
            Mes chiffres
          </Link>
        </div>
      )}

      {t.donnees?.membre.role === "vendeur" && <ChangerDePompiste enLigne={t.enLigne} />}
      {t.autresComptes > 0 && (
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          {t.autresComptes === 1 ? "1 saisie d’un autre pompiste attend" : `${t.autresComptes} saisies d’un autre pompiste attendent`} sur ce téléphone : il doit
          s’y reconnecter avec du réseau pour les envoyer.
        </p>
      )}
      <FileAttente t={t} />
      <Contenu t={t} />
    </main>
  );
}

function Contenu({ t }: { t: EtatTerrain }) {
  if (t.statut === "chargement") return <p className="py-10 text-center text-sm text-slate-500">Chargement…</p>;
  if (t.statut === "deconnecte")
    return (
      <Message titre="Connectez-vous d’abord" texte="La saisie s’ouvre après une première connexion avec du réseau.">
        <a href="/connexion?suite=/saisie" className={boutonPrincipal}>
          Se connecter
        </a>
      </Message>
    );
  if (t.statut === "sans_copie")
    return (
      <Message
        titre="Pas encore de données sur ce téléphone"
        texte="Ouvrez cette page une fois avec du réseau : vos pistolets et votre poste seront gardés pour travailler ensuite sans réseau."
      >
        <button type="button" className={boutonPrincipal} onClick={() => location.reload()}>
          Réessayer
        </button>
      </Message>
    );
  if (t.statut === "aucun_membre" || !t.donnees)
    return <Message titre="Accès non disponible" texte="Ce compte n’est rattaché à aucune station active." />;
  const role = t.donnees.membre.role;
  if (role === "vendeur") return <SaisieVendeur d={t.donnees} />;
  if (role === "chef_site") return <SaisieChef d={t.donnees} />;
  return (
    <Message titre="La saisie est réservée au terrain" texte="Pompistes et chefs de site saisissent ici. La direction suit les chiffres dans son tableau de bord.">
      <a href="/tableau-de-bord" className={boutonPrincipal}>
        Tableau de bord
      </a>
    </Message>
  );
}

function Message({ titre, texte, children }: { titre: string; texte: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-center">
      <p className="font-semibold text-slate-950">{titre}</p>
      <p className="text-sm text-slate-600">{texte}</p>
      {children}
    </div>
  );
}

function EtatReseau({ t }: { t: EtatTerrain }) {
  if (!t.enLigne)
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-1 text-xs font-medium text-white">
        <CloudOff size={14} strokeWidth={1.75} aria-hidden />
        Sans réseau
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-200/80">
      <Wifi size={14} strokeWidth={1.75} aria-hidden />
      En ligne
    </span>
  );
}

function Deconnexion({ enLigne }: { enLigne: boolean }) {
  const [envoi, setEnvoi] = useState(false);
  return (
    <button
      type="button"
      disabled={!enLigne || envoi}
      title={enLigne ? "Se déconnecter" : "Déconnexion possible avec du réseau"}
      aria-label="Se déconnecter"
      className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-white hover:text-slate-900 disabled:opacity-40"
      onClick={async () => {
        setEnvoi(true);
        await oublierCopie();
        await seDeconnecter();
      }}
    >
      <LogOut size={17} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

/** Téléphone partagé : le pompiste suivant se connecte en deux touches. */
function ChangerDePompiste({ enLigne }: { enLigne: boolean }) {
  const [envoi, setEnvoi] = useState(false);
  return (
    <button
      type="button"
      disabled={!enLigne || envoi}
      className={`${boutonSecondaire} w-full`}
      onClick={async () => {
        if (!confirm("Passer la main au pompiste suivant ? Vos saisies restent gardées sur le téléphone.")) return;
        setEnvoi(true);
        await oublierCopie();
        await changerDePompiste();
      }}
    >
      <UserRoundCog size={15} strokeWidth={1.75} aria-hidden />
      {enLigne ? "Changer de pompiste" : "Changer de pompiste (avec du réseau)"}
    </button>
  );
}

/** Bandeau des saisies en attente de réseau, et des saisies refusées. */
function FileAttente({ t }: { t: EtatTerrain }) {
  const [details, setDetails] = useState(false);
  const attente = t.file.filter((o) => !o.refusee);
  const refusees = t.file.filter((o) => o.refusee);

  return (
    <>
      {t.sessionExpiree && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <AlertTriangle size={16} strokeWidth={1.75} className="mt-0.5 shrink-0" aria-hidden />
          <p>
            Votre connexion a expiré : vos saisies sont gardées sur le téléphone.{" "}
            <a href="/connexion?suite=/saisie" className="font-semibold underline">
              Reconnectez-vous
            </a>{" "}
            pour les envoyer.
          </p>
        </div>
      )}
      {refusees.map((o) => (
        <div key={o.cle} className="flex flex-col gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-900 ring-1 ring-red-200">
          <p>
            <span className="font-semibold">{o.libelle} : refusée.</span> {o.refusee}
          </p>
          <button type="button" className={`${boutonSecondaire} w-fit`} onClick={() => o.cle !== undefined && abandonner(o.cle)}>
            Retirer cette saisie
          </button>
        </div>
      ))}
      {attente.length > 0 ? (
        <div className="rounded-xl bg-marque p-3 text-sm text-white">
          <div className="flex items-center justify-between gap-3">
            <button type="button" className="text-left" onClick={() => setDetails(!details)}>
              <span className="font-semibold">
                {attente.length} saisie{attente.length > 1 ? "s" : ""} en attente de réseau
              </span>
              <span className="block text-xs text-white/70">
                {t.envoiEnCours ? "Envoi en cours…" : "Gardée" + (attente.length > 1 ? "s" : "") + " sur le téléphone, envoi automatique."} Touchez pour le détail.
              </span>
            </button>
            <button
              type="button"
              disabled={!t.enLigne || t.envoiEnCours}
              onClick={() => synchroniser()}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-white/10 px-3 text-xs font-semibold hover:bg-white/20 disabled:opacity-50"
            >
              <RefreshCw size={14} strokeWidth={2} className={t.envoiEnCours ? "animate-spin" : ""} aria-hidden />
              Envoyer
            </button>
          </div>
          {details && (
            <ul className="mt-2 flex flex-col gap-1 border-t border-white/15 pt-2 text-xs text-white/85">
              {attente.map((o) => (
                <li key={o.cle} className="flex justify-between gap-2">
                  <span>{o.libelle}</span>
                  <span className="tabular-nums">{heure.format(new Date(o.creeLe))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        t.donnees &&
        t.dernierEnvoi && <p className="text-xs text-emerald-700">Tout est envoyé · dernier envoi à {heure.format(new Date(t.dernierEnvoi))}</p>
      )}
    </>
  );
}
