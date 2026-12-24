// Classes partagées des pages de l'application (équipe, stations, saisies) :
// mêmes champs et boutons que l'espace admin, en 16 px sur téléphone
// (évite le zoom automatique des navigateurs mobiles).
export const champ =
  "h-11 w-full rounded-lg border border-slate-200 bg-white px-3 text-base text-slate-900 shadow-[0_1px_1px_rgba(15,23,42,0.03)] placeholder:text-slate-400 focus:border-marque focus:ring-2 focus:ring-marque/15 focus:outline-none sm:h-10 sm:text-sm";
export const champPetit =
  "h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 focus:border-marque focus:ring-2 focus:ring-marque/15 focus:outline-none";
export const boutonPrincipal =
  "inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-marque px-4 text-sm font-semibold text-white shadow-[0_1px_1px_rgba(15,23,42,0.08)] hover:bg-marque-clair disabled:opacity-60 sm:h-10";
export const boutonSecondaire =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-800 hover:bg-slate-50 hover:text-slate-950 disabled:opacity-60";
export const boutonDanger =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 text-[13px] font-medium text-red-700 hover:bg-red-50 disabled:opacity-60";
export const carte = "min-w-0 rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]";
export const libelle = "flex flex-col gap-1.5 text-sm font-medium text-slate-800";
