import type { Metadata } from "next";
import { MonCompte } from "@/composants/admin/acces";
import { Tete } from "@/composants/admin/cadre";
import { exigerEditeur } from "@/lib/auth";
export const metadata: Metadata = { title: "Mon compte" };
export default async function Page() {
  const u = await exigerEditeur();
  return <div className="page"><Tete titre="Mon compte" /><MonCompte nom={u.nom} email={u.email} /></div>;
}
