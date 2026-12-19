"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { deposerDemande, type EtatDemande } from "@/app/actions/inscription";
import { criteresMotDePasse, estEmailProfessionnel, FORMES_JURIDIQUES, PROVINCES } from "@/lib/inscription";

const champ =
  "w-full rounded-lg border bg-white px-3 py-2.5 text-base aria-[invalid=true]:border-ecart aria-[invalid=true]:ring-2 aria-[invalid=true]:ring-ecart/20";

function Groupe({ titre, numero, children }: { titre: string; numero: number; children: React.ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 flex items-center gap-2 font-semibold text-marque">
        <span className="flex size-6 items-center justify-center rounded-full bg-ambre text-xs font-bold text-marque">
          {numero}
        </span>
        {titre}
      </legend>
      {children}
    </fieldset>
  );
}

function Libelle({ pour, children, aide }: { pour: string; children: React.ReactNode; aide?: string }) {
  return (
    <label htmlFor={`demande-${pour}`} className="mb-1 flex flex-col gap-0.5 text-sm font-medium">
      {children}
      {aide && <span className="text-xs font-normal text-slate-500">{aide}</span>}
    </label>
  );
}

// Avertit tout de suite si l'adresse est une messagerie gratuite.
function AlerteEmail({ email }: { email: string }) {
  if (!email.includes("@") || !email.split("@")[1]?.includes(".") || estEmailProfessionnel(email)) return null;
  return (
    <span className="mt-1 block text-xs font-medium text-ecart">
      Adresse personnelle : utilisez celle de l&apos;entreprise (ex. nom@votre-entreprise.cd).
    </span>
  );
}

// Demande d'inscription d'une entreprise : identité légale (RCCM…), siège,
// contacts, activité, directeur général et son mot de passe. Validée ensuite
// par l'équipe Ecarto.
export function FormulaireDemande({ lienConnexion }: { lienConnexion: string }) {
  const [etat, action, enCours] = useActionState<EtatDemande, FormData>(deposerDemande, {});
  const v = etat.valeurs ?? {};
  // Mots de passe gardés dans le navigateur seulement (le serveur ne les
  // renvoie jamais) : pas besoin de les retaper après une erreur.
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [visible, setVisible] = useState(false);
  const [emailEntreprise, setEmailEntreprise] = useState<string | null>(null);
  const [emailDg, setEmailDg] = useState<string | null>(null);
  const emailE = emailEntreprise ?? v.email ?? "";
  const emailD = emailDg ?? v.dg_email ?? "";
  const criteres = criteresMotDePasse(motDePasse, emailD);
  const remplis = criteres.filter((c) => c.ok).length;
  const force = motDePasse ? remplis / criteres.length : 0;
  const libelleForce = !motDePasse ? "" : force === 1 ? "Fort" : force >= 0.67 ? "Moyen" : "Faible";

  // Après une erreur, amener le doigt (et le lecteur d'écran) sur le champ en faute.
  useEffect(() => {
    if (!etat.champ) return;
    const el = document.getElementById(`demande-${etat.champ}`) ?? document.querySelector(`[name="${etat.champ}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: "center" });
      el.focus();
    }
  }, [etat]);

  if (etat.envoyee) {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-xl bg-green-50 p-5 ring-1 ring-juste/40">
        <p className="text-lg font-semibold text-juste">✓ Demande envoyée</p>
        <p className="text-sm text-slate-700">
          Merci{etat.envoyee.entreprise ? ` pour ${etat.envoyee.entreprise}` : ""}. L&apos;équipe Ecarto vérifie
          le RCCM et vous contacte pour activer l&apos;abonnement. Dès la validation, le directeur
          général se connecte avec son e-mail{etat.envoyee.email ? ` (${etat.envoyee.email})` : ""} et
          le mot de passe choisi.
        </p>
      </div>
    );
  }

  // Une propriété par champ : nom, valeur précédente, faute éventuelle.
  const p = (nom: string) => ({
    id: `demande-${nom}`,
    name: nom,
    defaultValue: v[nom] ?? "",
    "aria-invalid": etat.champ === nom ? true : undefined,
    className: `${champ} border-slate-300`,
  });

  return (
    <form key={etat.jeton ?? 0} action={action} className="flex flex-col gap-6">
      {/* Piège à robots, invisible pour un humain. */}
      <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <Groupe numero={1} titre="L'entreprise">
        <div>
          <Libelle pour="raison_sociale">Raison sociale *</Libelle>
          <input {...p("raison_sociale")} required maxLength={120} placeholder="Pétrole Kasaï SARL" autoComplete="organization" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="sigle">Sigle</Libelle>
            <input {...p("sigle")} maxLength={30} placeholder="PK" />
          </div>
          <div>
            <Libelle pour="forme_juridique">Forme juridique *</Libelle>
            <select {...p("forme_juridique")} required>
              <option value="" disabled>
                Choisir…
              </option>
              {FORMES_JURIDIQUES.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <Libelle pour="rccm" aide="Numéro du Registre du commerce (RCCM), tel qu'il figure sur l'extrait.">
            N° RCCM *
          </Libelle>
          <input
            {...p("rccm")}
            required
            maxLength={40}
            placeholder="CD/KNG/RCCM/23-B-01234"
            autoCapitalize="characters"
            className={`${champ} border-slate-300 font-mono uppercase`}
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="id_nat">Identification nationale (Id. Nat.)</Libelle>
            <input {...p("id_nat")} maxLength={40} placeholder="01-93-N12345X" className={`${champ} border-slate-300 font-mono uppercase`} />
          </div>
          <div>
            <Libelle pour="nif">Numéro impôt (NIF)</Libelle>
            <input {...p("nif")} maxLength={40} placeholder="A1234567B" className={`${champ} border-slate-300 font-mono uppercase`} />
          </div>
        </div>
      </Groupe>

      <Groupe numero={2} titre="Siège et contacts">
        <div>
          <Libelle pour="adresse">Adresse du siège *</Libelle>
          <input {...p("adresse")} required maxLength={200} placeholder="12, avenue du Commerce, Gombe" autoComplete="street-address" />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="ville">Ville *</Libelle>
            <input {...p("ville")} required maxLength={60} placeholder="Kinshasa" autoComplete="address-level2" />
          </div>
          <div>
            <Libelle pour="province">Province *</Libelle>
            <select {...p("province")} required>
              <option value="" disabled>
                Choisir…
              </option>
              {PROVINCES.map((pr) => (
                <option key={pr}>{pr}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="telephone">Téléphone de l&apos;entreprise *</Libelle>
            <input {...p("telephone")} type="tel" required placeholder="+243 81 234 5678" autoComplete="tel" />
          </div>
          <div>
            <Libelle pour="email" aide="Adresse professionnelle, au nom de domaine de l'entreprise.">
              E-mail de l&apos;entreprise *
            </Libelle>
            <input
              {...p("email")}
              type="email"
              required
              placeholder="contact@entreprise.cd"
              autoComplete="email"
              onChange={(e) => setEmailEntreprise(e.target.value)}
            />
            <AlerteEmail email={emailE} />
          </div>
        </div>
      </Groupe>

      <Groupe numero={3} titre="Activité et offre">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="nombre_stations">Nombre de stations *</Libelle>
            <input {...p("nombre_stations")} type="number" inputMode="numeric" min={1} max={500} required placeholder="4" />
          </div>
          <div>
            <Libelle pour="offre">Offre souhaitée *</Libelle>
            <select {...p("offre")} required>
              <option value="station">Station · 2 à 10 stations</option>
              <option value="reseau">Réseau · 20 stations et plus</option>
            </select>
          </div>
        </div>
      </Groupe>

      <Groupe numero={4} titre="Directeur général">
        <div>
          <Libelle pour="dg_nom_complet">Nom complet *</Libelle>
          <input {...p("dg_nom_complet")} required maxLength={100} autoComplete="name" />
        </div>
        <div>
          <Libelle pour="dg_telephone">Téléphone (WhatsApp) *</Libelle>
          <input {...p("dg_telephone")} type="tel" required placeholder="+243 99 111 2222" />
        </div>
        <div>
          <Libelle pour="message">Message (facultatif)</Libelle>
          <textarea {...p("message")} rows={2} maxLength={1000} placeholder="Ex. : nos stations sont à Kinshasa et Matadi." />
        </div>
      </Groupe>

      <Groupe numero={5} titre="Accès du directeur à Ecarto">
        <div>
          <Libelle pour="dg_email" aide="E-mail professionnel : il servira d'identifiant de connexion.">
            E-mail professionnel du directeur *
          </Libelle>
          <input
            {...p("dg_email")}
            type="email"
            required
            placeholder="direction@entreprise.cd"
            autoComplete="username"
            onChange={(e) => setEmailDg(e.target.value)}
          />
          <AlerteEmail email={emailD} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <Libelle pour="mot_de_passe">Mot de passe *</Libelle>
            <div className="relative">
              <input
                id="demande-mot_de_passe"
                name="mot_de_passe"
                type={visible ? "text" : "password"}
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                value={motDePasse}
                onChange={(e) => setMotDePasse(e.target.value)}
                aria-invalid={etat.champ === "mot_de_passe" ? true : undefined}
                aria-describedby="demande-criteres"
                className={`${champ} border-slate-300 pr-20`}
              />
              <button
                type="button"
                onClick={() => setVisible((x) => !x)}
                className="absolute inset-y-0 right-0 flex min-w-11 items-center px-3 text-xs font-semibold text-marque"
                aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
              >
                {visible ? "Masquer" : "Afficher"}
              </button>
            </div>
          </div>
          <div>
            <Libelle pour="confirmation">Confirmer le mot de passe *</Libelle>
            <input
              id="demande-confirmation"
              name="confirmation"
              type={visible ? "text" : "password"}
              required
              maxLength={72}
              autoComplete="new-password"
              value={confirmation}
              onChange={(e) => setConfirmation(e.target.value)}
              aria-invalid={etat.champ === "confirmation" || (confirmation && confirmation !== motDePasse) ? true : undefined}
              className={`${champ} border-slate-300`}
            />
            {confirmation && confirmation !== motDePasse && (
              <span className="mt-1 block text-xs font-medium text-ecart">Les deux saisies diffèrent.</span>
            )}
          </div>
        </div>

        {/* Jauge de force et critères, mis à jour pendant la saisie */}
        <div id="demande-criteres" className="rounded-xl bg-white p-3 ring-1 ring-slate-200" aria-live="polite">
          <div className="flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all ${
                  force === 1 ? "bg-juste" : force >= 0.67 ? "bg-ambre" : "bg-ecart"
                }`}
                style={{ width: `${Math.round(force * 100)}%` }}
              />
            </div>
            <span className="w-14 text-right text-xs font-semibold text-slate-600">{libelleForce}</span>
          </div>
          <ul className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
            {criteres.map((c) => (
              <li key={c.cle} className={c.ok ? "text-juste" : "text-slate-500"}>
                <span aria-hidden>{c.ok ? "✓" : "○"}</span> {c.texte}
                <span className="sr-only">{c.ok ? " : respecté" : " : manquant"}</span>
              </li>
            ))}
          </ul>
        </div>
      </Groupe>

      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="certification"
          value="oui"
          required
          defaultChecked={v.certification === "oui"}
          aria-invalid={etat.champ === "certification" ? true : undefined}
          className="mt-0.5 size-5 shrink-0"
        />
        Je certifie que ces informations sont exactes et que je suis autorisé(e) à engager l&apos;entreprise.
      </label>

      {etat.erreur && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-ecart">
          {etat.erreur}
        </p>
      )}
      {/* En bas : envoyer la demande, ou aller à la connexion */}
      <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-5 sm:grid-cols-2">
        <button
          type="submit"
          disabled={enCours}
          className="min-h-12 rounded-xl bg-ambre px-5 font-semibold text-marque shadow-sm hover:brightness-105 disabled:opacity-60"
        >
          {enCours ? "Envoi…" : "Envoyer la demande d'inscription"}
        </button>
        <Link
          href={lienConnexion}
          scroll={false}
          className="flex min-h-12 items-center justify-center rounded-xl border-2 border-marque px-5 font-semibold text-marque hover:bg-marque hover:text-white"
        >
          Déjà inscrit ? Se connecter
        </Link>
      </div>
      <p className="text-xs text-slate-500">
        * obligatoire. Le compte du directeur reste bloqué tant que l&apos;équipe Ecarto n&apos;a pas validé
        la demande. Ecarto ne conserve jamais votre mot de passe en clair.
      </p>
    </form>
  );
}
