import type { Metadata } from "next";
import { EcranSaisie } from "@/components/terrain/ecran";

export const metadata: Metadata = { title: "Saisie" };

// Page statique, sans aucune donnée dans son HTML : le service worker peut
// donc la garder pour l'ouvrir sans réseau. Les données viennent ensuite de
// la copie locale du téléphone ou de Supabase (RLS).
export default function Saisie() {
  return <EcranSaisie />;
}
