"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
export function Onglets() {
  const c = usePathname();
  return <nav className="onglets" aria-label="Sections des paramètres">{[["/admin/parametres", "Informations de la revue"], ["/admin/parametres/utilisateurs", "Utilisateurs et accès"]].map(([h, t]) => <Link key={h} href={h} aria-current={c === h ? "page" : undefined}>{t}</Link>)}</nav>;
}
