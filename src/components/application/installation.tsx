"use client";

import { useSyncExternalStore } from "react";
import { Download, Share, X } from "lucide-react";
import { MarqueLogo } from "@/components/logo";

// Installation d'Ecarto comme application (PWA).
// - Android, Chrome et Edge sur ordinateur : le navigateur propose
//   l'installation (évènement beforeinstallprompt) ; on la déclenche au clic.
// - iPhone et iPad : Safari ne propose rien tout seul ; on explique le geste
//   « Partager → Sur l'écran d'accueil ».
// Le bandeau ne s'affiche pas dans l'application déjà installée, et se tait
// 14 jours après « Plus tard ».

type InviteInstallation = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Etat = {
  invite: InviteInstallation | null;
  installee: boolean;
  ios: boolean;
  masque: boolean;
  /** Quelques secondes après l'ouverture : laisse au navigateur le temps de proposer l'installation. */
  pret: boolean;
  /** Fenêtre « Comment installer » ouverte. */
  guide: boolean;
};

const CLE_REPORT = "ecarto-installation-plus-tard";
const QUATORZE_JOURS = 14 * 24 * 60 * 60 * 1000;
const ETAT_SERVEUR: Etat = { invite: null, installee: true, ios: false, masque: false, pret: false, guide: false };

let etat: Etat = ETAT_SERVEUR;
const abonnes = new Set<() => void>();
const changer = (partiel: Partial<Etat>) => {
  etat = { ...etat, ...partiel };
  abonnes.forEach((f) => f());
};

if (typeof window !== "undefined") {
  const autonome =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const ua = navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  let report = 0;
  try {
    report = Number(localStorage.getItem(CLE_REPORT) ?? 0) || 0;
  } catch {}
  etat = { invite: null, installee: autonome, ios, masque: report > Date.now(), pret: false, guide: false };
  window.setTimeout(() => changer({ pret: true }), 2500);

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    changer({ invite: e as InviteInstallation });
  });
  window.addEventListener("appinstalled", () => changer({ invite: null, installee: true, guide: false }));

  // Le service worker ne garde aucune donnée : il rend l'application
  // installable et affiche une page « Pas de connexion » sans réseau.
  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    const enregistrer = () =>
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    if (document.readyState === "complete") enregistrer();
    else window.addEventListener("load", enregistrer, { once: true });
  }
}

function useInstallation() {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => etat,
    () => ETAT_SERVEUR,
  );
}

/** Installe en un geste si le navigateur le permet, sinon ouvre le guide. */
async function installer() {
  const invite = etat.invite;
  if (!invite) {
    changer({ guide: true });
    return;
  }
  await invite.prompt();
  const { outcome } = await invite.userChoice;
  changer({ invite: null, installee: outcome === "accepted" });
}

function plusTard() {
  try {
    localStorage.setItem(CLE_REPORT, String(Date.now() + QUATORZE_JOURS));
  } catch {}
  changer({ masque: true, guide: false });
}

/** Bandeau en bas d'écran, sur toutes les pages, tant qu'Ecarto n'est pas installé. */
export function BandeauInstallation() {
  const { invite, installee, masque, pret, guide } = useInstallation();
  if (installee) return null;
  if (guide) return <GuideInstallation />;
  if (masque || (!pret && !invite)) return null;

  return (
    <div
      role="dialog"
      aria-label="Installer l’application Ecarto"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-2xl bg-white p-4 shadow-xl ring-1 ring-slate-200 sm:inset-x-auto sm:right-4 sm:bottom-4"
    >
      <div className="flex items-start gap-3">
        <MarqueLogo className="size-11 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-marque">Installer l’application Ecarto</p>
          <p className="mt-0.5 text-sm text-slate-600">
            Ouvrez Ecarto depuis votre écran d’accueil ou votre bureau, comme une application, sans passer par le navigateur.
          </p>
        </div>
        <button
          type="button"
          onClick={plusTard}
          className="-m-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          aria-label="Fermer"
        >
          <X className="size-4" strokeWidth={1.75} />
        </button>
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={plusTard}
          className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          Plus tard
        </button>
        <button
          type="button"
          onClick={installer}
          className="inline-flex items-center gap-2 rounded-xl bg-marque px-4 py-2 text-sm font-semibold text-white hover:bg-marque-clair"
        >
          <Download className="size-4" strokeWidth={1.75} />
          {invite ? "Installer" : "Comment installer"}
        </button>
      </div>
    </div>
  );
}

type Etape = React.ReactNode;

/** Les gestes à faire, selon le téléphone ou l'ordinateur et le navigateur. */
function etapesSelonAppareil(): { appareil: string; etapes: Etape[] } {
  const ua = navigator.userAgent;
  const ios = etat.ios;
  const android = /android/i.test(ua);
  const samsung = /samsungbrowser/i.test(ua);
  const firefox = /firefox|fxios/i.test(ua);
  const edge = /edg(e|a|ios)?\//i.test(ua);
  const chromeIos = /crios|edgios/i.test(ua);
  const safariMac = !ios && /macintosh/i.test(ua) && /safari/i.test(ua) && !/chrome|chromium|edg|firefox/i.test(ua);
  const partager = <Share className="inline size-4 align-[-2px]" strokeWidth={1.75} aria-label="Partager" />;

  if (ios && (chromeIos || firefox))
    return {
      appareil: "iPhone ou iPad",
      etapes: [<>Touchez {partager} Partager (en haut ou en bas de l’écran).</>, "Choisissez « Sur l’écran d’accueil ».", "Touchez « Ajouter ». Si l’option manque, ouvrez ecartotec.com dans Safari."],
    };
  if (ios)
    return {
      appareil: "iPhone ou iPad (Safari)",
      etapes: [<>Touchez {partager} Partager, en bas de l’écran.</>, "Faites défiler et choisissez « Sur l’écran d’accueil ».", "Touchez « Ajouter » en haut à droite."],
    };
  if (android && samsung)
    return {
      appareil: "Android (Samsung Internet)",
      etapes: ["Touchez le menu ≡ en bas à droite.", "Choisissez « Ajouter la page à », puis « Écran d’accueil »."],
    };
  if (android && firefox)
    return { appareil: "Android (Firefox)", etapes: ["Touchez le menu ⋮.", "Choisissez « Installer » ou « Ajouter à l’écran d’accueil »."] };
  if (android)
    return {
      appareil: "Android",
      etapes: ["Touchez le menu ⋮ en haut à droite.", "Choisissez « Installer l’application » ou « Ajouter à l’écran d’accueil ».", "Confirmez avec « Installer »."],
    };
  if (safariMac)
    return { appareil: "Mac (Safari)", etapes: ["Menu « Fichier » en haut de l’écran.", "Choisissez « Ajouter au Dock », puis « Ajouter »."] };
  if (firefox)
    return {
      appareil: "Ordinateur (Firefox)",
      etapes: ["Firefox n’installe pas les applications web sur ordinateur.", "Ouvrez ecartotec.com dans Chrome ou Edge, puis cliquez sur « Installer Ecarto »."],
    };
  if (edge)
    return {
      appareil: "Ordinateur (Edge)",
      etapes: ["Cliquez sur le menu … en haut à droite.", "Choisissez « Applications », puis « Installer ce site en tant qu’application »."],
    };
  return {
    appareil: "Ordinateur (Chrome)",
    etapes: [
      "Cliquez sur l’icône d’installation à droite de la barre d’adresse, si elle est là.",
      "Sinon : menu ⋮ en haut à droite, puis « Caster, enregistrer et partager » → « Installer la page… » (ou « Installer Ecarto »).",
    ],
  };
}

/** Fenêtre « Comment installer », pour les navigateurs qui n'installent pas en un geste. */
function GuideInstallation() {
  const { appareil, etapes } = etapesSelonAppareil();
  const fermer = () => changer({ guide: false });
  return (
    <div className="fixed inset-0 z-50 grid place-items-end bg-slate-950/40 p-3 sm:place-items-center" onClick={fermer}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Comment installer Ecarto"
        className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <MarqueLogo className="size-11 shrink-0" />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-marque">Installer Ecarto</p>
            <p className="text-sm text-slate-500">{appareil}</p>
          </div>
          <button
            type="button"
            onClick={fermer}
            className="-m-1 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Fermer"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>
        <ol className="mt-4 flex flex-col gap-3 text-sm text-slate-700">
          {etapes.map((e, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ambre text-xs font-semibold text-marque">{i + 1}</span>
              <span className="pt-0.5">{e}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xs text-slate-500">L’icône Ecarto apparaît ensuite sur votre écran d’accueil ou votre bureau.</p>
        <div className="mt-4 flex justify-end">
          <button type="button" onClick={fermer} className="rounded-xl bg-marque px-4 py-2 text-sm font-semibold text-white hover:bg-marque-clair">
            Compris
          </button>
        </div>
      </div>
    </div>
  );
}

/** Lien « Installer l'application » (pied de page), tant qu'Ecarto n'est pas installé. */
export function LienInstallation({ className = "" }: { className?: string }) {
  const { installee } = useInstallation();
  if (installee) return null;
  return (
    <button type="button" onClick={installer} className={`inline-flex items-center gap-1.5 ${className}`}>
      <Download className="size-4" strokeWidth={1.75} />
      Installer l’application
    </button>
  );
}

/** Bouton d'en-tête des espaces connectés : toujours là tant qu'Ecarto n'est pas installé. */
export function BoutonInstallation({ className = "" }: { className?: string }) {
  const { installee } = useInstallation();
  if (installee) return null;
  return (
    <button
      type="button"
      onClick={installer}
      className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-marque transition-colors hover:bg-white ${className}`}
      aria-label="Installer l’application Ecarto"
      title="Installer l’application Ecarto"
    >
      <Download size={17} strokeWidth={1.75} aria-hidden />
      <span className="hidden sm:inline">Installer</span>
    </button>
  );
}
