import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { siteConfig } from "@/config/site";
import { BandeauInstallation } from "@/components/application/installation";

// Geist : police moderne et très lisible, hébergée avec le site (aucun appel
// à Google côté visiteur), variable (un seul fichier pour toutes les graisses),
// sous-ensemble latin (accents français compris), affichage immédiat.
const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist", display: "swap" });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: siteConfig.nom, template: `%s · ${siteConfig.nom}` },
  description: siteConfig.description,
  applicationName: siteConfig.nom,
  // iPhone : nom et barre d'état une fois ajouté à l'écran d'accueil.
  appleWebApp: { capable: true, title: siteConfig.nom, statusBarStyle: "default" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b2545",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${geist.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <BandeauInstallation />
      </body>
    </html>
  );
}
