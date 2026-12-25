import type { Metadata } from "next";
import {
  Banknote,
  Briefcase,
  Calculator,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Fuel,
  LayoutGrid,
  ListOrdered,
  Mail,
  Users,
  type LucideIcon,
} from "lucide-react";
import {
  AppelFinal,
  BandeauPage,
  BarreLaterale,
  CorpsPage,
  EnTeteSite,
  PiedDePage,
  TitreSection,
  type EntreeSommaire,
} from "@/components/site/cadre";

export const metadata: Metadata = {
  title: "Fonctionnement",
  description: "L’écart à trois, le déroulé d’un poste et l’écran de chaque rôle.",
};

const SOMMAIRE: EntreeSommaire[] = [
  { href: "#ecart", libelle: "L’écart à trois", Icone: Fuel },
  { href: "#fonctionnement", libelle: "Comment ça marche", Icone: ListOrdered },
  { href: "#roles", libelle: "Chacun son écran", Icone: LayoutGrid },
];

const TROIS: { Icone: LucideIcon; titre: string; qui: string; texte: string; donne: string }[] = [
  {
    Icone: Fuel,
    titre: "Index des pompes",
    qui: "Pompiste",
    texte: "Il relève ses index au début et à la fin de son service, avec une photo du compteur.",
    donne: "Litres vendus",
  },
  {
    Icone: Droplets,
    titre: "Jauge des cuves",
    qui: "Chef de station",
    texte: "Il mesure chaque cuve ; Ecarto convertit les centimètres en litres avec le barème.",
    donne: "Litres sortis de la cuve",
  },
  {
    Icone: Banknote,
    titre: "Caisse du vendeur",
    qui: "Pompiste",
    texte: "Espèces, mobile money, carte, bons : tout ce qui est encaissé est saisi.",
    donne: "Francs encaissés",
  },
];

const ETAPES: { Icone: LucideIcon; moment: string; titre: string; texte: string }[] = [
  {
    Icone: ClipboardCheck,
    moment: "Ouverture",
    titre: "Le chef ouvre le poste",
    texte: "Il affecte chaque pompiste à ses pistolets et mesure les cuves.",
  },
  {
    Icone: Camera,
    moment: "Pendant le poste",
    titre: "Les saisies arrivent",
    texte: "Les pompistes saisissent index et caisse, avec photo, même sans réseau.",
  },
  {
    Icone: Calculator,
    moment: "Clôture",
    titre: "Ecarto calcule les écarts",
    texte: "Écart de caisse par pompiste et écart de cuve par produit, poste par poste.",
  },
  {
    Icone: Mail,
    moment: "21 h",
    titre: "Le rapport du soir",
    texte: "La direction reçoit le bilan par e-mail ; tout se suit aussi en direct.",
  },
];

const ROLES: { Icone: LucideIcon; role: string; ecran: string; voit: string[] }[] = [
  { Icone: Fuel, role: "Pompiste", ecran: "Mon service", voit: ["Ses litres et sa caisse", "Son écart du jour", "Sa semaine"] },
  { Icone: Users, role: "Chef de station", ecran: "Ma station", voit: ["Ses postes", "Ses pompistes", "Ses cuves"] },
  {
    Icone: Calculator,
    role: "Comptable et agents",
    ecran: "Tableau général",
    voit: ["Le comptable général : tout", "Chaque agent : ses stations", "En lecture seule"],
  },
  { Icone: Briefcase, role: "Direction", ecran: "Tableau général", voit: ["Toutes les stations", "En direct", "Le rapport du soir"] },
];

// Illustration : un écran de saisie de pompiste (exemple).
function EcranSaisie() {
  return (
    <div className="mx-auto w-full max-w-[17rem] rounded-[2rem] bg-slate-900 p-2.5 shadow-2xl shadow-black/40 ring-1 ring-white/10" aria-hidden>
      <div className="overflow-hidden rounded-[1.5rem] bg-slate-50 text-slate-900">
        <div className="bg-marque px-4 pt-4 pb-5 text-white">
          <p className="text-[11px] text-white/60">Mon service · exemple</p>
          <p className="mt-0.5 text-sm font-semibold">Pistolet 2 · Gasoil</p>
        </div>
        <div className="-mt-3 flex flex-col gap-2 px-3 pb-4">
          {[
            { l: "Index de début", v: "184 210,5" },
            { l: "Index de fin", v: "185 642,0" },
          ].map(({ l, v }) => (
            <div key={l} className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <p className="text-[11px] text-slate-500">{l}</p>
              <p className="text-base font-semibold tabular-nums">{v}</p>
            </div>
          ))}
          <div className="flex items-center gap-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
            <Camera size={16} strokeWidth={1.75} className="text-slate-400" />
            <p className="text-[12px] text-slate-600">Photo du compteur jointe</p>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
            <p className="text-[12px] font-medium text-emerald-800">Caisse juste</p>
            <CheckCircle2 size={16} strokeWidth={2} className="text-emerald-700" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Fonctionnement() {
  return (
    <div className="flex flex-1 flex-col">
      <EnTeteSite actif="fonctionnement" />
      <BandeauPage
        surtitre="Fonctionnement"
        titre="Trois chiffres qui doivent"
        accent="tomber juste."
        texte="Index des pompes, jauge des cuves, caisse du vendeur : Ecarto les rapproche à chaque poste et vous dit où, quand et chez qui l’écart apparaît."
        illustration={<EcranSaisie />}
      />

      <CorpsPage barre={<BarreLaterale sommaire={SOMMAIRE} />}>
        {/* ---- L'écart à trois ------------------------------------------ */}
        <section id="ecart" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection
            surtitre="L’écart à trois"
            titre="Trois sources, un seul verdict"
            texte="Chaque chiffre est saisi par la personne qui le connaît le mieux. Ecarto fait le reste."
          />
          <div className="grid gap-4 md:grid-cols-3">
            {TROIS.map(({ Icone, titre, qui, texte, donne }) => (
              <article key={titre} className="flex flex-col rounded-2xl bg-white p-6 ring-1 ring-slate-200">
                <div className="flex items-center justify-between">
                  <span className="grid size-12 place-items-center rounded-2xl bg-marque text-ambre shadow-lg shadow-marque/20" aria-hidden>
                    <Icone size={22} strokeWidth={1.75} />
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{qui}</span>
                </div>
                <h3 className="mt-4 font-semibold text-slate-950">{titre}</h3>
                <p className="mt-1 flex-1 text-sm text-slate-600">{texte}</p>
                <p className="mt-4 border-t border-slate-100 pt-3 text-[13px] text-slate-500">
                  Donne : <span className="font-semibold text-slate-900">{donne}</span>
                </p>
              </article>
            ))}
          </div>
          <div className="flex flex-col gap-3 rounded-2xl bg-white p-5 ring-1 ring-slate-200 sm:flex-row sm:items-center sm:gap-6 md:p-6">
            <p className="text-xs font-semibold tracking-wider text-amber-700 uppercase sm:w-24 sm:shrink-0">Le calcul</p>
            <div className="grid flex-1 gap-3 text-sm sm:grid-cols-2">
              <p className="rounded-xl bg-slate-50 p-3 text-slate-700">
                <span className="font-semibold text-slate-950">Écart de cuve</span> = litres sortis de la cuve − litres vendus aux
                pompes
              </p>
              <p className="rounded-xl bg-slate-50 p-3 text-slate-700">
                <span className="font-semibold text-slate-950">Écart de caisse</span> = francs encaissés − litres vendus × prix
              </p>
            </div>
          </div>
        </section>

        {/* ---- Déroulé d'un poste --------------------------------------- */}
        <section id="fonctionnement" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection surtitre="Comment ça marche" titre="Une journée dans une station" />
          <ol className="relative flex flex-col gap-4 before:absolute before:top-6 before:bottom-6 before:left-6 before:w-px before:bg-gradient-to-b before:from-ambre/60 before:to-ambre/10 md:grid md:grid-cols-4 md:before:hidden">
            {ETAPES.map(({ Icone, moment, titre, texte }, i) => (
              <li key={titre} className="relative flex gap-4 md:flex-col md:rounded-2xl md:bg-white md:p-6 md:ring-1 md:ring-slate-200">
                <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-white text-marque ring-1 ring-slate-200 md:bg-amber-50 md:text-amber-700 md:ring-amber-200/70" aria-hidden>
                  <Icone size={20} strokeWidth={1.75} />
                  <span className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-ambre text-[11px] font-bold text-marque ring-2 ring-white">
                    {i + 1}
                  </span>
                </span>
                <div className="rounded-2xl bg-white p-4 ring-1 ring-slate-200 md:bg-transparent md:p-0 md:ring-0">
                  <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">{moment}</p>
                  <h3 className="mt-1 font-semibold text-slate-950">{titre}</h3>
                  <p className="mt-1 text-sm text-slate-600">{texte}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* ---- Chacun son écran ----------------------------------------- */}
        <section id="roles" className="flex scroll-mt-24 flex-col gap-6">
          <TitreSection
            surtitre="Chacun son écran"
            titre="Chacun ne voit que ce qui le concerne"
            texte="La règle est inscrite dans la base de données, pas seulement dans l’écran."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            {ROLES.map(({ Icone, role, ecran, voit }) => (
              <article key={role} className="flex gap-4 rounded-2xl bg-white p-5 ring-1 ring-slate-200">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-marque/5 text-marque" aria-hidden>
                  <Icone size={20} strokeWidth={1.75} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-950">{role}</h3>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-800 ring-1 ring-sky-200/80 ring-inset">
                      {ecran}
                    </span>
                  </div>
                  <ul className="mt-2 flex flex-col gap-1 text-sm text-slate-600">
                    {voit.map((v) => (
                      <li key={v} className="flex items-center gap-2">
                        <CheckCircle2 size={14} strokeWidth={2} className="shrink-0 text-emerald-600" aria-hidden />
                        {v}
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
          <AppelFinal />
        </section>
      </CorpsPage>
      <PiedDePage />
    </div>
  );
}
