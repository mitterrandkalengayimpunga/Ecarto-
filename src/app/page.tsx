import Link from "next/link";
import { siteConfig } from "@/config/site";

export default function Accueil() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight">{siteConfig.nom}</h1>
      <p className="text-lg text-slate-600">{siteConfig.slogan}</p>
      <p className="text-slate-600">{siteConfig.description}</p>
      <Link
        href="/connexion"
        className="rounded-lg bg-slate-900 px-4 py-3 text-center font-medium text-white"
      >
        Se connecter
      </Link>
    </main>
  );
}
