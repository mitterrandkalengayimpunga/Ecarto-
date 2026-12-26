import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Clock, MailCheck, TriangleAlert } from "lucide-react";
import { EnTeteSite, PiedDePage } from "@/components/site/cadre";
import { cleSecreteConfiguree, createAdminClient } from "@/lib/supabase/admin";
import { verifierJeton, type ResultatJeton } from "@/lib/verification-email";
import { confirmerEmail } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Confirmer votre e-mail", robots: { index: false } };

type Etat = ResultatJeton | "a-confirmer" | "deja" | "confirme" | "trop" | "erreur";

async function lireEtat(id: string, jeton: string, demande: string | undefined): Promise<{ etat: Etat; entreprise?: string }> {
  if (!/^[0-9a-f-]{36}$/.test(id) || !jeton || !cleSecreteConfiguree()) return { etat: "invalide" };
  const { data } = await createAdminClient()
    .from("demandes_inscription")
    .select("email, raison_sociale, email_verifie_le")
    .eq("id", id)
    .maybeSingle();
  if (!data) return { etat: "invalide" };
  const resultat = verifierJeton(id, data.email, jeton);
  if (resultat !== "valide") return { etat: resultat };
  // Le nom de l'entreprise n'est montré qu'à qui détient un lien valide.
  if (demande === "trop" || demande === "erreur") return { etat: demande, entreprise: data.raison_sociale };
  return { etat: data.email_verifie_le ? (demande === "confirme" ? "confirme" : "deja") : "a-confirmer", entreprise: data.raison_sociale };
}

const MESSAGES: Record<Exclude<Etat, "a-confirmer" | "valide">, { titre: string; texte: string; ton: "ok" | "attention" }> = {
  confirme: {
    titre: "E-mail confirmé",
    texte: "Merci. L’équipe Ecarto vous appellera pour vérifier votre RCCM et activer votre compte.",
    ton: "ok",
  },
  deja: {
    titre: "E-mail déjà confirmé",
    texte: "Cette adresse a déjà été confirmée. L’équipe Ecarto vous contactera pour activer votre compte.",
    ton: "ok",
  },
  expire: {
    titre: "Lien expiré",
    texte: "Ce lien n’est valable que 7 jours. Écrivez-nous : nous vous en enverrons un nouveau.",
    ton: "attention",
  },
  invalide: {
    titre: "Lien non valable",
    texte: "Ce lien est incomplet ou n’est plus valable. Vérifiez que vous l’avez copié en entier, ou écrivez-nous.",
    ton: "attention",
  },
  trop: {
    titre: "Trop d’essais",
    texte: "Trop de tentatives depuis cette connexion. Réessayez dans un quart d’heure.",
    ton: "attention",
  },
  erreur: {
    titre: "Un problème est survenu",
    texte: "La confirmation n’a pas pu être enregistrée. Réessayez dans un instant.",
    ton: "attention",
  },
};

export default async function VerifierEmail({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const un = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const id = un(p.d);
  const jeton = un(p.t).slice(0, 200);
  const { etat, entreprise } = await lireEtat(id, jeton, un(p.etat) || undefined);
  const message = etat === "a-confirmer" || etat === "valide" ? null : MESSAGES[etat];

  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite />
      <main id="contenu" className="flex flex-1 items-center justify-center bg-slate-50 px-4 py-16">
        <div className="w-full max-w-md rounded-3xl bg-white p-7 text-center shadow-xl shadow-marque/5 ring-1 ring-slate-200 sm:p-9">
          {message ? (
            <>
              <span
                className={`mx-auto grid size-14 place-items-center rounded-2xl ${
                  message.ton === "ok" ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-amber-50 text-amber-700 ring-1 ring-amber-200"
                }`}
                aria-hidden
              >
                {message.ton === "ok" ? <CheckCircle2 size={26} strokeWidth={1.75} /> : etat === "expire" ? <Clock size={26} strokeWidth={1.75} /> : <TriangleAlert size={26} strokeWidth={1.75} />}
              </span>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-marque">{message.titre}</h1>
              {entreprise && message.ton === "ok" && <p className="mt-1 font-medium text-slate-900">{entreprise}</p>}
              <p className="mt-3 text-slate-600">{message.texte}</p>
              <div className="mt-6 flex flex-col gap-2">
                {message.ton === "attention" && (
                  <Link href="/contact" className="flex min-h-12 items-center justify-center rounded-xl bg-marque px-5 font-semibold text-white">
                    Nous écrire
                  </Link>
                )}
                <Link href="/" className="flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold text-marque ring-1 ring-slate-300">
                  Retour à l’accueil
                </Link>
              </div>
            </>
          ) : (
            <>
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-marque text-ambre" aria-hidden>
                <MailCheck size={26} strokeWidth={1.75} />
              </span>
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-marque">Confirmez votre e-mail</h1>
              <p className="mt-3 text-slate-600">
                Demande d’inscription de <span className="font-semibold text-slate-900">{entreprise}</span>. Confirmez que
                cette adresse est bien celle de votre entreprise.
              </p>
              <form action={confirmerEmail} className="mt-6">
                <input type="hidden" name="d" value={id} />
                <input type="hidden" name="t" value={jeton} />
                <button type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-marque px-5 font-semibold text-white">
                  <CheckCircle2 size={18} strokeWidth={2} aria-hidden /> Confirmer mon e-mail
                </button>
              </form>
              <p className="mt-4 text-xs text-slate-500">
                Vous n’êtes pas à l’origine de cette demande ? Ne cliquez pas : aucun compte ne sera activé.
              </p>
            </>
          )}
        </div>
      </main>
      <PiedDePage />
    </div>
  );
}
