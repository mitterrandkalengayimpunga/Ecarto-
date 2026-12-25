import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, CircleHelp, Mail, MessageCircle, Phone, Send, UserCheck } from "lucide-react";
import { BandeauPage, BarreLaterale, CorpsPage, EnTeteSite, PiedDePage, TitreSection, type EntreeSommaire } from "@/components/site/cadre";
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

// Illustration de la bannière : ce qui se passe après un message.
function ApresMessage() {
  const etapes = [
    { Icone: Send, titre: "Vous écrivez", texte: "En moins de deux minutes" },
    { Icone: UserCheck, titre: "Nous lisons", texte: "Il arrive chez l’équipe Ecarto" },
    { Icone: Phone, titre: "Nous vous répondons", texte: "Téléphone, WhatsApp ou e-mail" },
  ];
  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl bg-white/10 p-5 ring-1 ring-white/15 backdrop-blur-sm" aria-hidden>
      <p className="text-xs font-semibold tracking-wider text-ambre uppercase">Après votre message</p>
      <ol className="mt-4 flex flex-col gap-4">
        {etapes.map(({ Icone, titre, texte }, i) => (
          <li key={titre} className="flex items-center gap-3">
            <span className="relative grid size-11 shrink-0 place-items-center rounded-xl bg-white text-marque">
              <Icone size={18} strokeWidth={1.75} />
              {i === 2 && (
                <CheckCircle2 size={16} strokeWidth={2.5} className="absolute -right-1.5 -bottom-1.5 rounded-full bg-marque text-emerald-400" />
              )}
            </span>
            <div>
              <p className="text-sm font-semibold text-white">{titre}</p>
              <p className="text-[13px] text-white/65">{texte}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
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
        titre="Parlons de"
        accent="vos stations."
        illustration={<ApresMessage />}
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
        <section id="ecrire" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection
            surtitre="Nous écrire"
            titre="Laissez-nous un message"
            texte="Démonstration, tarifs, assistance ou partenariat : dites-nous ce dont vous avez besoin."
          />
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
          <div className="overflow-hidden rounded-3xl bg-white shadow-xl shadow-marque/5 ring-1 ring-slate-200">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4 sm:px-7">
              <span className="grid size-10 place-items-center rounded-xl bg-marque text-ambre" aria-hidden>
                <Send size={18} strokeWidth={1.75} />
              </span>
              <div>
                <p className="font-semibold text-slate-950">Formulaire de contact</p>
                <p className="text-[13px] text-slate-500">Réponse par téléphone, WhatsApp ou e-mail.</p>
              </div>
            </div>
            <div className="p-5 sm:p-7">
              <FormulaireContact jeton={jeton} />
            </div>
          </div>
        </section>

        <section id="questions" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Questions fréquentes" titre="Avant de nous écrire" />
          <div className="divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200">
            {QUESTIONS.map(({ q, r }) => (
              <details key={q} className="group px-5 py-4 [&_summary::-webkit-details-marker]:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-slate-950">
                  {q}
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 transition-transform group-open:rotate-45" aria-hidden>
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
