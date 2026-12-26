"use client";

import { useActionState } from "react";
import {
  accepterDemande,
  refuserDemande,
  renvoyerVerification,
  type EtatTraitement,
} from "@/app/administration/actions";

import { CheckCircle2, Mail, MailWarning, MessageCircle, Phone, Send } from "lucide-react";
import { lienWhatsApp } from "@/lib/admin/abonnement";

const champ = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-base";
const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ecartotec.com";
const bouton =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-800 hover:bg-slate-50";

// Boutons de contact : WhatsApp (message prérempli), appel, e-mail (prérempli).
function Contacter({ telephone, email, sujet, message }: { telephone: string; email: string | null; sujet: string; message: string }) {
  const wa = lienWhatsApp(telephone);
  const chiffres = telephone.replace(/[^\d+]/g, "");
  return (
    <div className="flex flex-wrap gap-2">
      {wa && (
        <a href={`${wa}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer" className={bouton}>
          <MessageCircle size={16} strokeWidth={1.75} aria-hidden /> WhatsApp
        </a>
      )}
      {chiffres && (
        <a href={`tel:${chiffres}`} className={bouton}>
          <Phone size={16} strokeWidth={1.75} aria-hidden /> Appeler
        </a>
      )}
      {email && (
        <a
          href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(message)}`}
          className={bouton}
        >
          <Mail size={16} strokeWidth={1.75} aria-hidden /> E-mail
        </a>
      )}
    </div>
  );
}

export type DemandeAffichee = {
  id: string;
  recue: string;
  raison_sociale: string;
  sigle: string | null;
  forme_juridique: string;
  rccm: string;
  id_nat: string | null;
  nif: string | null;
  adresse: string;
  ville: string;
  province: string;
  telephone: string;
  email: string;
  nombre_stations: number;
  offre: string;
  dg_nom_complet: string;
  dg_telephone: string;
  dg_email: string | null;
  message: string | null;
  email_verifie_le: string | null;
  email_verifie?: string;
};

// État de l'e-mail de l'entreprise : confirmé par le lien, ou lien à renvoyer.
function EtatEmail({ d }: { d: DemandeAffichee }) {
  const [etat, renvoyer, enCours] = useActionState<EtatTraitement, FormData>(renvoyerVerification, {});
  if (d.email_verifie_le) {
    return (
      <p className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
        <CheckCircle2 size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
        <span>
          <span className="font-medium">E-mail confirmé par le lien</span>
          {d.email_verifie ? ` le ${d.email_verifie}` : ""}.
        </span>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-amber-200 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-center gap-2 text-sm text-amber-900">
        <MailWarning size={16} strokeWidth={1.75} className="shrink-0" aria-hidden />
        <span>
          <span className="font-medium">E-mail pas encore confirmé</span> par le lien envoyé à l’entreprise.
        </span>
      </p>
      <form action={renvoyer} className="flex items-center gap-2">
        <input type="hidden" name="id" value={d.id} />
        <button type="submit" disabled={enCours} className={`${bouton} whitespace-nowrap disabled:opacity-60`}>
          <Send size={14} strokeWidth={1.75} aria-hidden /> {enCours ? "Envoi…" : "Renvoyer le lien"}
        </button>
      </form>
      {(etat.ok || etat.erreur) && (
        <p role="status" className={`text-xs sm:basis-full ${etat.erreur ? "text-ecart" : "text-juste"}`}>
          {etat.erreur ?? etat.ok}
        </p>
      )}
    </div>
  );
}

export function CarteDemande({ d }: { d: DemandeAffichee }) {
  const [etatOk, accepter, acceptEnCours] = useActionState<EtatTraitement, FormData>(accepterDemande, {});
  const [etatNon, refuser, refusEnCours] = useActionState<EtatTraitement, FormData>(refuserDemande, {});

  if (etatOk.succes) {
    const { entreprise, email, motDePasse } = etatOk.succes;
    return (
      <li role="status" className="rounded-xl border border-juste bg-green-50 p-4 text-sm">
        <p className="font-semibold text-juste">« {entreprise} » est inscrite.</p>
        {motDePasse ? (
          <>
            <p className="mt-1">Remettez ces identifiants au directeur général :</p>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
              <dt className="text-slate-500">E-mail</dt>
              <dd className="font-mono">{email}</dd>
              <dt className="text-slate-500">Mot de passe provisoire</dt>
              <dd className="font-mono text-lg font-bold tracking-wider">{motDePasse}</dd>
            </dl>
            <p className="mt-2 text-xs text-slate-600">Ce mot de passe ne sera plus affiché.</p>
          </>
        ) : (
          <p className="mt-1">
            Compte débloqué. L’entreprise se connecte avec <span className="font-mono">{email}</span> et le
            mot de passe choisi lors de la demande.
          </p>
        )}
        <p className="mt-3 font-medium text-slate-800">Prévenir l’entreprise :</p>
        <div className="mt-2">
          <Contacter
            telephone={d.dg_telephone || d.telephone}
            email={d.email}
            sujet="Votre compte Ecarto est activé"
            message={`Bonjour ${d.dg_nom_complet}, votre compte Ecarto pour ${entreprise} est activé. Connectez-vous sur ${SITE}/connexion avec l’adresse ${email}${motDePasse ? " et le mot de passe provisoire que nous vous avons remis" : " et le mot de passe choisi lors de l’inscription"}. Vous avez 14 jours d’essai. L’équipe Ecarto`}
          />
        </div>
      </li>
    );
  }
  if (etatNon.ok) {
    return <li className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">{d.raison_sociale} : demande refusée.</li>;
  }

  const ligne = (libelle: string, valeur: string | number | null) =>
    valeur ? (
      <>
        <dt className="text-slate-500">{libelle}</dt>
        <dd className="break-words">{valeur}</dd>
      </>
    ) : null;

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">
          {d.raison_sociale}
          {d.sigle && <span className="text-slate-500"> ({d.sigle})</span>}
        </p>
        <p className="text-xs text-slate-500">reçue le {d.recue}</p>
      </div>
      <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        {ligne("Forme", d.forme_juridique)}
        <dt className="text-slate-500">RCCM</dt>
        <dd className="font-mono font-semibold">{d.rccm}</dd>
        {ligne("Id. Nat.", d.id_nat)}
        {ligne("NIF", d.nif)}
        {ligne("Siège", `${d.adresse}, ${d.ville} (${d.province})`)}
        {ligne("Téléphone", d.telephone)}
        {ligne("Compte (connexion)", d.email)}
        {ligne("Stations", `${d.nombre_stations} · offre ${d.offre === "reseau" ? "Réseau" : "Station"}`)}
        {ligne("Directeur", [d.dg_nom_complet, d.dg_telephone, d.dg_email].filter(Boolean).join(" · "))}
        {ligne("Message", d.message)}
      </dl>

      <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
        <p className="text-sm font-medium text-amber-900">1. Vérifier que la demande vient bien de l’entreprise</p>
        <p className="mt-0.5 text-xs text-amber-900/80">Appelez ou écrivez au numéro et à l’adresse indiqués avant d’accepter.</p>
        <div className="mt-2 flex flex-col gap-2">
          <EtatEmail d={d} />
          <Contacter
            telephone={d.telephone}
            email={d.email}
            sujet={`Ecarto : confirmation de votre demande d’inscription (${d.raison_sociale})`}
            message={`Bonjour, ici l’équipe Ecarto. Nous avons reçu la demande d’inscription de ${d.raison_sociale} (RCCM ${d.rccm}) avec l’adresse ${d.email}. Pouvez-vous confirmer que cette demande vient bien de vous ? Merci.`}
          />
          {d.dg_telephone && d.dg_telephone !== d.telephone && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-600">Directeur général :</span>
              <Contacter
                telephone={d.dg_telephone}
                email={d.dg_email}
                sujet={`Ecarto : confirmation de votre demande d’inscription (${d.raison_sociale})`}
                message={`Bonjour ${d.dg_nom_complet}, ici l’équipe Ecarto. Nous avons reçu la demande d’inscription de ${d.raison_sociale} (RCCM ${d.rccm}). Pouvez-vous confirmer que vous en êtes à l’origine ? Merci.`}
              />
            </div>
          )}
        </div>
      </div>

      <p className="mt-4 text-sm font-medium text-slate-800">2. Décider</p>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        <form action={accepter} className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3">
          <input type="hidden" name="id" value={d.id} />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Matricule du directeur
            <input name="matricule" required placeholder="DG001" autoCapitalize="characters" className={champ} />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" name="verifiee" value="oui" required className="mt-1 size-4 accent-marque" />
            <span>J’ai vérifié la demande auprès de l’entreprise (appel, WhatsApp ou e-mail).</span>
          </label>
          <button
            type="submit"
            disabled={acceptEnCours}
            className="rounded-lg bg-marque px-4 py-2 font-medium text-white disabled:opacity-60"
          >
            {acceptEnCours ? "Création…" : "Accepter et créer le compte"}
          </button>
          {etatOk.erreur && <p role="alert" className="text-sm text-ecart">{etatOk.erreur}</p>}
        </form>
        <form action={refuser} className="flex flex-col gap-2 rounded-lg bg-slate-50 p-3">
          <input type="hidden" name="id" value={d.id} />
          <label className="flex flex-col gap-1 text-sm font-medium">
            Motif du refus
            <input name="motif" required placeholder="RCCM introuvable" className={champ} />
          </label>
          <button
            type="submit"
            disabled={refusEnCours}
            className="rounded-lg px-4 py-2 font-medium text-ecart ring-1 ring-ecart/40 disabled:opacity-60"
          >
            Refuser
          </button>
          {etatNon.erreur && <p role="alert" className="text-sm text-ecart">{etatNon.erreur}</p>}
        </form>
      </div>
    </li>
  );
}
