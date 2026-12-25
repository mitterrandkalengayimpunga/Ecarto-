"use client";

import { useActionState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { envoyerMessage, type EtatContact } from "@/app/contact/actions";
import { SUJETS } from "@/lib/contact";
import { boutonPrincipal, champ, libelle } from "@/components/styles";

export function FormulaireContact({ jeton }: { jeton: string }) {
  const [etat, action, enCours] = useActionState<EtatContact, FormData>(envoyerMessage, {});

  if (etat.envoye) {
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-6">
        <CheckCircle2 size={28} strokeWidth={1.75} className="text-emerald-700" aria-hidden />
        <p className="text-lg font-semibold text-emerald-900">Message envoyé, merci.</p>
        <p className="text-sm text-emerald-900/80">L’équipe Ecarto vous répond par téléphone, WhatsApp ou e-mail.</p>
      </div>
    );
  }

  const v = etat.valeurs ?? {};
  const invalide = (c: string) => (etat.champ === c ? { "aria-invalid": true as const } : {});
  const zone = `${champ} aria-[invalid=true]:border-ecart`;

  return (
    <form action={action} key={JSON.stringify(v)} className="flex flex-col gap-4" noValidate={false}>
      <input type="hidden" name="jeton" value={jeton} />
      {/* Piège à robots, invisible pour un humain. */}
      <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className={libelle}>
          Nom complet
          <input name="nom" required minLength={2} maxLength={120} autoComplete="name" defaultValue={v.nom} className={zone} {...invalide("nom")} />
        </label>
        <label className={libelle}>
          <span>
            Entreprise <span className="font-normal text-slate-400">(facultatif)</span>
          </span>
          <input name="entreprise" maxLength={160} autoComplete="organization" defaultValue={v.entreprise} className={zone} />
        </label>
        <label className={libelle}>
          Téléphone (WhatsApp)
          <input name="telephone" type="tel" maxLength={30} autoComplete="tel" placeholder="+243 81 234 5678" defaultValue={v.telephone} className={zone} {...invalide("telephone")} />
        </label>
        <label className={libelle}>
          E-mail
          <input name="email" type="email" maxLength={254} autoComplete="email" defaultValue={v.email} className={zone} {...invalide("email")} />
        </label>
      </div>
      <p className="-mt-2 text-xs text-slate-500">Un téléphone ou un e-mail suffit pour que nous puissions vous répondre.</p>

      <label className={libelle}>
        Sujet
        <select name="sujet" required defaultValue={v.sujet ?? ""} className={zone} {...invalide("sujet")}>
          <option value="" disabled>
            Choisir…
          </option>
          {SUJETS.map((s) => (
            <option key={s.valeur} value={s.valeur}>
              {s.libelle}
            </option>
          ))}
        </select>
      </label>

      <label className={libelle}>
        Message
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          defaultValue={v.message}
          placeholder="Nombre de stations, ville, ce que vous voulez savoir…"
          className={`${zone} h-auto min-h-32 py-2.5 sm:h-auto`}
          {...invalide("message")}
        />
      </label>

      {etat.erreur && (
        <p role="alert" className="text-sm font-medium text-ecart">
          {etat.erreur}
        </p>
      )}
      <button type="submit" disabled={enCours} className={`${boutonPrincipal} sm:self-start`}>
        <Send size={16} strokeWidth={1.75} aria-hidden />
        {enCours ? "Envoi…" : "Envoyer le message"}
      </button>
      <p className="text-xs text-slate-500">Vos coordonnées servent uniquement à vous répondre.</p>
    </form>
  );
}
