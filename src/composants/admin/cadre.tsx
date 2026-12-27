import { DM_Sans } from "next/font/google";
import "@/app/admin/admin.css";

const sans = DM_Sans({ subsets: ["latin", "latin-ext"], variable: "--sans", display: "swap" });
export const Cadre = ({ classe, children }: { classe: string; children: React.ReactNode }) => <div className={`adm ${classe} ${sans.variable}`}>{children}</div>;

export const Tete = ({ titre, sous, children }: { titre: string; sous?: React.ReactNode; children?: React.ReactNode }) => (
  <div className="tete"><div><h1>{titre}</h1>{sous && <p>{sous}</p>}</div>{children && <div className="rang">{children}</div>}</div>
);
