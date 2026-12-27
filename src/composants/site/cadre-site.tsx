import { DM_Sans } from "next/font/google";
import { Entete } from "./entete";
import { Pied } from "./pied";
import "@/app/site.css";

const sans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--sans", display: "swap" });

export const CadreSite = ({ children }: { children: React.ReactNode }) => (
  <div className={`site ${sans.variable}`}><Entete /><main id="contenu">{children}</main><Pied /></div>
);
