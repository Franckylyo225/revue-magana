import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FormConnexion } from "@/composants/admin/acces";
import { utilisateurCourant } from "@/lib/auth";
export const metadata: Metadata = { title: "Connexion" };
export default async function Page() {
  if (await utilisateurCourant()) redirect("/admin");
  return <FormConnexion />;
}
