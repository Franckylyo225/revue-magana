import type { Metadata, Viewport } from "next";
import { urlSite } from "@/lib/texte";

export const metadata: Metadata = {
  metadataBase: new URL(urlSite()),
  title: { default: "MAGANA — L'analyse du discours dans tous ses sens", template: "%s | MAGANA" },
  description: "Revue scientifique en libre accès consacrée à l'analyse du discours en Afrique et dans ses diasporas.",
  openGraph: { siteName: "MAGANA", locale: "fr_FR", type: "website", images: ["/images/voix.jpg"] },
};
export const viewport: Viewport = { themeColor: "#faf7f0" };

export default function Racine({ children }: { children: React.ReactNode }) {
  // data-scroll-behavior : arrivée directe en haut de la nouvelle page, défilement doux réservé aux ancres.
  return <html lang="fr" data-scroll-behavior="smooth"><body>{children}</body></html>;
}
