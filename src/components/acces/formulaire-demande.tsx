"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { deposerDemande, type EtatDemande } from "@/app/actions/inscription";
import { criteresMotDePasse, estEmailProfessionnel, FORMES_JURIDIQUES, PROVINCES } from "@/lib/inscription";

const ETAPES = [
  { titre: "Entreprise", champs: ["raison_sociale", "sigle", "forme_juridique", "rccm", "id_nat", "nif"] },
  {
    titre: "Siège et activité",
    champs: [
      "adresse", "ville", "province", "telephone", "nombre_stations", "offre",
      "dg_nom_complet", "dg_telephone", "dg_email", "message",
    ],
  },
  { titre: "Compte", champs: ["email", "mot_de_passe", "confirmation", "certification"] },
] as const;

function etapeDuChamp(champ?: string): number {
  const i = ETAPES.findIndex((e) => (e.champs as readonly string[]).includes(champ ?? ""));
  return i < 0 ? ETAPES.length - 1 : i;
}

const champ =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-ambre focus:bg-white focus:ring-2 focus:ring-ambre/30 focus:outline-none aria-[invalid=true]:border-ecart aria-[invalid=true]:bg-red-50/40";

function Libelle({ pour, children, aide }: { pour: string; children: React.ReactNode; aide?: string }) {
  return (
    <label htmlFor={`demande-${pour}`} className="mb-1.5 flex flex-col gap-0.5 text-sm font-medium text-slate-800">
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
      Adresse personnelle : utilisez celle de l’entreprise (ex. contact@votre-entreprise.cd).
    </span>
  );
}

// Demande d'inscription d'une entreprise, en 3 étapes :
// 1. identité légale (RCCM…), 2. siège, activité, directeur général,
// 3. compte de l'entreprise (e-mail professionnel + mot de passe fort).
// Validée ensuite par l'équipe Ecarto.
export function FormulaireDemande({ lienConnexion, jeton: jetonAntiRobot }: { lienConnexion: string; jeton: string }) {
  const [etat, action, enCours] = useActionState<EtatDemande, FormData>(deposerDemande, {});
  // Mots de passe gardés dans le navigateur seulement (le serveur ne les
  // renvoie jamais) : pas besoin de les retaper après une erreur.
  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");

  if (etat.envoyee) {
    return (
      <div role="status" className="flex flex-col gap-3 rounded-2xl bg-emerald-50 p-5 ring-1 ring-emerald-200">
        <p className="text-lg font-semibold text-juste">✓ Demande envoyée</p>
        <p className="text-sm text-slate-700">
          Merci{etat.envoyee.entreprise ? ` pour ${etat.envoyee.entreprise}` : ""}. L’équipe Ecarto vérifie le
          RCCM et vous contacte pour activer l’abonnement. Dès la validation, connectez-vous avec l’e-mail
          de l’entreprise{etat.envoyee.email ? ` (${etat.envoyee.email})` : ""} et le mot de passe choisi.
        </p>
        <p className="rounded-xl bg-white p-3 text-sm text-slate-700 ring-1 ring-emerald-200">
          <span className="font-semibold text-slate-900">Vérifiez votre boîte e-mail.</span> Nous venons d’envoyer un
          lien à l’adresse de l’entreprise : cliquez dessus pour la confirmer. Pensez à regarder dans les courriers
          indésirables.
        </p>
        <Link
          href={lienConnexion}
          scroll={false}
          className="flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-800"
        >
          Aller à la connexion
        </Link>
      </div>
    );
  }

  return (
    // Redessiné à chaque réponse du serveur : les valeurs saisies reviennent
    // et l'étape du champ en faute s'ouvre.
    <Etapes
      key={etat.jeton ?? 0}
      etat={etat}
      action={action}
      enCours={enCours}
      lienConnexion={lienConnexion}
      jetonAntiRobot={jetonAntiRobot}
      motDePasse={motDePasse}
      setMotDePasse={setMotDePasse}
      confirmation={confirmation}
      setConfirmation={setConfirmation}
    />
  );
}

function Etapes({
  etat,
  action,
  enCours,
  lienConnexion,
  jetonAntiRobot,
  motDePasse,
  setMotDePasse,
  confirmation,
  setConfirmation,
}: {
  etat: EtatDemande;
  action: (f: FormData) => void;
  enCours: boolean;
  lienConnexion: string;
  jetonAntiRobot: string;
  motDePasse: string;
  setMotDePasse: (v: string) => void;
  confirmation: string;
  setConfirmation: (v: string) => void;
}) {
  const v = etat.valeurs ?? {};
  const [etape, setEtape] = useState(() => (etat.jeton ? etapeDuChamp(etat.champ) : 0));
  const [visible, setVisible] = useState(false);
  const [email, setEmail] = useState(v.email ?? "");
  const derniere = etape === ETAPES.length - 1;

  const criteres = criteresMotDePasse(motDePasse, email);
  const force = motDePasse ? criteres.filter((c) => c.ok).length / criteres.length : 0;
  const libelleForce = !motDePasse ? "" : force === 1 ? "Fort" : force >= 0.67 ? "Moyen" : "Faible";

  // Après une erreur du serveur, amener le curseur sur le champ en faute.
  useEffect(() => {
    if (!etat.champ) return;
    const el = document.getElementById(`demande-${etat.champ}`) ?? document.querySelector(`[name="${etat.champ}"]`);
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ block: "center" });
      el.focus();
    }
  }, [etat.champ]);

  // Passer à l'étape suivante seulement si les champs de celle-ci sont bons.
  function continuer(form: HTMLFormElement | null) {
    const bloc = form?.querySelector(`[data-etape="${etape}"]`);
    const invalide = bloc ? [...bloc.querySelectorAll("input, select, textarea")].find(
      (el) => !(el as HTMLInputElement).checkValidity(),
    ) : undefined;
    if (invalide) {
      (invalide as HTMLInputElement).reportValidity();
      return;
    }
    setEtape(etape + 1);
    bloc?.closest(".overflow-y-auto")?.scrollTo({ top: 0, behavior: "smooth" });
  }

  const p = (nom: string) => ({
    id: `demande-${nom}`,
    name: nom,
    defaultValue: v[nom] ?? "",
    "aria-invalid": etat.champ === nom ? true : undefined,
    className: champ,
  });
  const bloc = (i: number) => ({
    "data-etape": i,
    hidden: etape !== i,
    className: "flex flex-col gap-4",
  });

  return (
    <form
      action={action}
      className="flex flex-col gap-6"
      onKeyDown={(e) => {
        // Entrée dans un champ : étape suivante plutôt qu'envoi prématuré.
        if (e.key === "Enter" && !derniere && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          continuer(e.currentTarget);
        }
      }}
    >
      <input type="hidden" name="jeton" value={jetonAntiRobot} />
      {/* Piège à robots, invisible pour un humain. */}
      <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      {/* Progression */}
      <ol className="grid grid-cols-3 gap-2" aria-label={`Étape ${etape + 1} sur ${ETAPES.length}`}>
        {ETAPES.map((e, i) => (
          <li key={e.titre} className="flex flex-col gap-1.5" aria-current={i === etape ? "step" : undefined}>
            <span className={`h-1.5 rounded-full ${i <= etape ? "bg-ambre" : "bg-slate-200"}`} />
            <span className={`text-xs ${i === etape ? "font-semibold text-slate-900" : "text-slate-500"}`}>
              {i + 1}. {e.titre}
            </span>
          </li>
        ))}
      </ol>

      {/* Étape 1 · Entreprise */}
      <div {...bloc(0)}>
        <div>
          <Libelle pour="raison_sociale">Raison sociale *</Libelle>
          <input {...p("raison_sociale")} required minLength={2} maxLength={120} placeholder="Pétrole Kasaï SARL" autoComplete="organization" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
          <Libelle pour="rccm" aide="Registre du commerce, tel qu’il figure sur l’extrait.">
            N° RCCM *
          </Libelle>
          <input
            {...p("rccm")}
            required
            minLength={6}
            maxLength={40}
            placeholder="CD/KNG/RCCM/23-B-01234"
            autoCapitalize="characters"
            className={`${champ} font-mono uppercase`}
          />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Libelle pour="id_nat">Id. Nat.</Libelle>
            <input {...p("id_nat")} maxLength={40} placeholder="01-93-N12345X" className={`${champ} font-mono uppercase`} />
          </div>
          <div>
            <Libelle pour="nif">NIF</Libelle>
            <input {...p("nif")} maxLength={40} placeholder="A1234567B" className={`${champ} font-mono uppercase`} />
          </div>
        </div>
      </div>

      {/* Étape 2 · Siège, activité, directeur */}
      <div {...bloc(1)}>
        <div>
          <Libelle pour="adresse">Adresse du siège *</Libelle>
          <input {...p("adresse")} required minLength={5} maxLength={200} placeholder="12, avenue du Commerce, Gombe" autoComplete="street-address" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Libelle pour="ville">Ville *</Libelle>
            <input {...p("ville")} required minLength={2} maxLength={60} placeholder="Kinshasa" autoComplete="address-level2" />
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Libelle pour="telephone">Téléphone de l’entreprise *</Libelle>
            <input {...p("telephone")} type="tel" required pattern="\+?[0-9 ]{6,20}" placeholder="+243 81 234 5678" autoComplete="tel" />
          </div>
          <div>
            <Libelle pour="nombre_stations">Nombre de stations *</Libelle>
            <input {...p("nombre_stations")} type="number" inputMode="numeric" min={1} max={500} required placeholder="4" />
          </div>
        </div>
        <div>
          <Libelle pour="offre">Offre souhaitée *</Libelle>
          <select {...p("offre")} required>
            <option value="station">Station · 2 à 10 stations</option>
            <option value="reseau">Réseau · 20 stations et plus</option>
          </select>
        </div>

        <p className="mt-2 text-sm font-semibold text-slate-900">Directeur général</p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Libelle pour="dg_nom_complet">Nom complet *</Libelle>
            <input {...p("dg_nom_complet")} required minLength={3} maxLength={100} autoComplete="name" />
          </div>
          <div>
            <Libelle pour="dg_telephone">Téléphone (WhatsApp) *</Libelle>
            <input {...p("dg_telephone")} type="tel" required pattern="\+?[0-9 ]{6,20}" placeholder="+243 99 111 2222" />
          </div>
        </div>
        <div>
          <Libelle pour="dg_email">E-mail du directeur (facultatif)</Libelle>
          <input {...p("dg_email")} type="email" maxLength={120} placeholder="nom@exemple.com" />
        </div>
        <div>
          <Libelle pour="message">Message (facultatif)</Libelle>
          <textarea {...p("message")} rows={2} maxLength={1000} placeholder="Ex. : nos stations sont à Kinshasa et Matadi." />
        </div>
      </div>

      {/* Étape 3 · Compte de l'entreprise */}
      <div {...bloc(2)}>
        <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          Ces identifiants serviront à connecter votre entreprise à Ecarto.
        </p>
        <div>
          <Libelle pour="email" aide="Au nom de domaine de l’entreprise. Gmail, Yahoo, Outlook… refusés.">
            E-mail professionnel de l’entreprise *
          </Libelle>
          <input
            {...p("email")}
            type="email"
            required
            maxLength={120}
            placeholder="contact@entreprise.cd"
            autoComplete="username"
            onChange={(e) => setEmail(e.target.value)}
          />
          <AlerteEmail email={email} />
        </div>
        <div>
          <Libelle pour="mot_de_passe">Mot de passe *</Libelle>
          <div className="relative">
            <input
              id="demande-mot_de_passe"
              name="mot_de_passe"
              type={visible ? "text" : "password"}
              required={derniere}
              minLength={12}
              maxLength={72}
              autoComplete="new-password"
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              aria-invalid={etat.champ === "mot_de_passe" ? true : undefined}
              aria-describedby="demande-criteres"
              className={`${champ} pr-24`}
            />
            <button
              type="button"
              onClick={() => setVisible((x) => !x)}
              className="absolute inset-y-0 right-0 flex min-w-11 items-center px-3.5 text-sm font-semibold text-amber-700"
              aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
            >
              {visible ? "Masquer" : "Afficher"}
            </button>
          </div>
          {/* Jauge de force et critères, mis à jour pendant la saisie */}
          <div id="demande-criteres" className="mt-2" aria-live="polite">
            <div className="flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    force === 1 ? "bg-juste" : force >= 0.67 ? "bg-ambre" : "bg-ecart"
                  }`}
                  style={{ width: `${Math.round(force * 100)}%` }}
                />
              </div>
              <span className="w-12 text-right text-xs font-semibold text-slate-600">{libelleForce}</span>
            </div>
            <ul className="mt-2 flex flex-wrap gap-1.5 text-xs">
              {criteres.map((c) => (
                <li
                  key={c.cle}
                  className={`rounded-full px-2.5 py-1 ${c.ok ? "bg-emerald-50 text-juste" : "bg-slate-100 text-slate-500"}`}
                >
                  <span aria-hidden>{c.ok ? "✓ " : ""}</span>
                  {c.texte}
                  <span className="sr-only">{c.ok ? " : respecté" : " : manquant"}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div>
          <Libelle pour="confirmation">Confirmer le mot de passe *</Libelle>
          <input
            id="demande-confirmation"
            name="confirmation"
            type={visible ? "text" : "password"}
            required={derniere}
            maxLength={72}
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            aria-invalid={etat.champ === "confirmation" || (confirmation && confirmation !== motDePasse) ? true : undefined}
            className={champ}
          />
          {confirmation && confirmation !== motDePasse && (
            <span className="mt-1 block text-xs font-medium text-ecart">Les deux saisies diffèrent.</span>
          )}
        </div>
        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            name="certification"
            value="oui"
            required={derniere}
            defaultChecked={v.certification === "oui"}
            aria-invalid={etat.champ === "certification" ? true : undefined}
            className="mt-0.5 size-5 shrink-0 accent-amber-500"
          />
          Je certifie que ces informations sont exactes et que je suis autorisé(e) à engager l’entreprise.
        </label>
      </div>

      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-ecart ring-1 ring-red-200">
          {etat.erreur}
        </p>
      )}

      {/* En bas : avancer ou envoyer, puis aller à la connexion */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5">
        <div className="flex gap-3">
          {etape > 0 && (
            <button
              type="button"
              onClick={() => setEtape(etape - 1)}
              className="min-h-12 rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-700"
            >
              Retour
            </button>
          )}
          {derniere ? (
            <button
              type="submit"
              disabled={enCours}
              className="min-h-12 flex-1 rounded-xl bg-ambre px-5 font-semibold text-slate-900 shadow-sm hover:brightness-105 disabled:opacity-60"
            >
              {enCours ? "Envoi…" : "Envoyer la demande"}
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => continuer(e.currentTarget.form)}
              className="min-h-12 flex-1 rounded-xl bg-ambre px-5 font-semibold text-slate-900 shadow-sm hover:brightness-105"
            >
              Continuer
            </button>
          )}
        </div>
        <Link
          href={lienConnexion}
          scroll={false}
          className="flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 font-semibold text-slate-800 hover:border-ambre hover:bg-amber-50"
        >
          Entreprise déjà inscrite ? Se connecter
        </Link>
        <p className="text-center text-xs text-slate-500">
          * obligatoire. Le compte reste bloqué jusqu’à la validation. Ecarto ne conserve jamais votre mot de
          passe en clair.
        </p>
      </div>
    </form>
  );
}
