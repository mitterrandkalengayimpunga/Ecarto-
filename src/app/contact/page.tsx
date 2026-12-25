import type { Metadata } from "next";
import Link from "next/link";
import { CircleHelp, Mail, MessageCircle, Phone, Send } from "lucide-react";
import { BandeauPage, BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, type EntreeSommaire } from "@/components/site/cadre";
import { jetonFormulaire } from "@/lib/anti-robot";
import { CONTACT } from "@/lib/contact";
import { FormulaireContact } from "./formulaire";

export const metadata: Metadata = {
  title: "Contact",
  description: "Une question sur Ecarto, une démonstration, les tarifs ? Écrivez-nous.",
};

// Jeton anti-robot neuf à chaque affichage.
export const dynamic = "force-dynamic";

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#ecrire", libelle: "Nous écrire", Icone: Send },
  { href: "#questions", libelle: "Questions fréquentes", Icone: CircleHelp },
];

const QUESTIONS = [
  {
    q: "Combien de temps faut-il pour ouvrir un compte ?",
    r: "Après votre demande en ligne, notre équipe vérifie votre RCCM et vous contacte par téléphone ou WhatsApp. Le compte est activé dès la vérification faite.",
  },
  { q: "Y a-t-il une période d’essai ?", r: "Oui : 14 jours d’essai à partir de l’activation du compte." },
  { q: "Faut-il acheter du matériel ?", r: "Non. Un téléphone suffit pour chaque pompiste et chaque chef de site ; la direction peut aussi utiliser un ordinateur." },
  { q: "Qui voit nos chiffres ?", r: "Seuls les membres de votre entreprise, selon leur rôle. L’équipe Ecarto ne voit aucune donnée de vente." },
];

function lienWhatsApp(telephone: string): string | null {
  const chiffres = telephone.replace(/\D/g, "");
  return chiffres.length >= 9 ? `https://wa.me/${chiffres}` : null;
}

export default function Contact() {
  const jeton = jetonFormulaire("contact");
  const wa = CONTACT.telephone ? lienWhatsApp(CONTACT.telephone) : null;
  const canaux = [
    wa && { href: wa, Icone: MessageCircle, titre: "WhatsApp", texte: CONTACT.telephone, externe: true },
    CONTACT.telephone && { href: `tel:${CONTACT.telephone.replace(/[^\d+]/g, "")}`, Icone: Phone, titre: "Téléphone", texte: CONTACT.telephone, externe: false },
    CONTACT.email && { href: `mailto:${CONTACT.email}`, Icone: Mail, titre: "E-mail", texte: CONTACT.email, externe: false },
  ].filter(Boolean) as { href: string; Icone: typeof Mail; titre: string; texte: string; externe: boolean }[];

  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="contact" />
      <BandeauPage
        surtitre="Contact"
        titre="Parlons de vos stations"
        texte="Une démonstration, une question sur les tarifs ou besoin d’aide ? Laissez-nous un message : nous vous répondons par téléphone, WhatsApp ou e-mail."
      />

      <CorpsPage
        barre={
          <BarreLaterale sommaire={SOMMAIRE}>
            {canaux.map(({ href, Icone, titre, texte, externe }) => (
              <a
                key={titre}
                href={href}
                {...(externe ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5 hover:border-slate-300"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-marque/5 text-marque" aria-hidden>
                  <Icone size={16} strokeWidth={1.75} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-950">{titre}</span>
                  <span className="block truncate text-[13px] text-slate-500">{texte}</span>
                </span>
              </a>
            ))}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-sm font-semibold text-slate-950">Déjà client ?</p>
              <p className="mt-0.5 text-[13px] text-slate-500">Retrouvez vos tableaux de bord.</p>
              <Link href="/?acces=connexion" scroll={false} className="mt-2 inline-block text-[13px] font-medium text-marque hover:underline">
                Se connecter
              </Link>
            </div>
          </BarreLaterale>
        }
      >
        <section id="ecrire" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Nous écrire</h2>
          {canaux.length > 0 && (
            <div className="flex flex-wrap gap-2 lg:hidden">
              {canaux.map(({ href, Icone, titre, externe }) => (
                <a
                  key={titre}
                  href={href}
                  {...(externe ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-800"
                >
                  <Icone size={16} strokeWidth={1.75} aria-hidden /> {titre}
                </a>
              ))}
            </div>
          )}
          <div className="rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:p-7">
            <FormulaireContact jeton={jeton} />
          </div>
        </section>

        <section id="questions" className="flex scroll-mt-24 flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight text-marque">Questions fréquentes</h2>
          <div className="divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
            {QUESTIONS.map(({ q, r }) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-950">
                  {q}
                  <span className="text-xl leading-none text-slate-400 transition-transform group-open:rotate-45" aria-hidden>
                    +
                  </span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{r}</p>
              </details>
            ))}
          </div>
        </section>
      </CorpsPage>

      <PiedDePage />
    </div>
  );
}
