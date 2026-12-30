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
};

const CLE_REPORT = "ecarto-installation-plus-tard";
const QUATORZE_JOURS = 14 * 24 * 60 * 60 * 1000;
const ETAT_SERVEUR: Etat = { invite: null, installee: true, ios: false, masque: false };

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
  etat = { invite: null, installee: autonome, ios, masque: report > Date.now() };

  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    changer({ invite: e as InviteInstallation });
  });
  window.addEventListener("appinstalled", () => changer({ invite: null, installee: true }));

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

async function installer() {
  const invite = etat.invite;
  if (!invite) return;
  await invite.prompt();
  const { outcome } = await invite.userChoice;
  changer({ invite: null, installee: outcome === "accepted" });
}

function plusTard() {
  try {
    localStorage.setItem(CLE_REPORT, String(Date.now() + QUATORZE_JOURS));
  } catch {}
  changer({ masque: true });
}

/** Bandeau en bas d'écran, sur toutes les pages, quand l'installation est possible. */
export function BandeauInstallation() {
  const { invite, installee, ios, masque } = useInstallation();
  if (installee || (!invite && !ios) || masque) return null;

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
          {invite ? (
            <p className="mt-0.5 text-sm text-slate-600">
              Ouvrez Ecarto depuis votre écran d’accueil, comme une application, sans passer par le navigateur.
            </p>
          ) : (
            <p className="mt-0.5 text-sm text-slate-600">
              Sur iPhone ou iPad, touchez{" "}
              <Share className="inline size-4 align-[-2px]" strokeWidth={1.75} aria-label="Partager" />{" "}
              Partager, puis «&nbsp;Sur l’écran d’accueil&nbsp;».
            </p>
          )}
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
          {invite ? "Plus tard" : "Compris"}
        </button>
        {invite && (
          <button
            type="button"
            onClick={installer}
            className="inline-flex items-center gap-2 rounded-xl bg-marque px-4 py-2 text-sm font-semibold text-white hover:bg-marque-clair"
          >
            <Download className="size-4" strokeWidth={1.75} />
            Installer
          </button>
        )}
      </div>
    </div>
  );
}

/** Lien « Installer l'application » (pied de page), visible seulement quand c'est possible. */
export function LienInstallation({ className = "" }: { className?: string }) {
  const { invite, installee, ios } = useInstallation();
  if (installee || (!invite && !ios)) return null;
  return (
    <button
      type="button"
      onClick={invite ? installer : () => changer({ masque: false })}
      className={`inline-flex items-center gap-1.5 ${className}`}
    >
      <Download className="size-4" strokeWidth={1.75} />
      Installer l’application
    </button>
  );
}
