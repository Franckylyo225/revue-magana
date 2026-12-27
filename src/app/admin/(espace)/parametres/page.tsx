import type { Metadata } from "next";
import { FormulairePage } from "@/composants/admin/formulaire-page";
import { exigerSuper } from "@/lib/auth";
import { PAGES } from "@/lib/pages";
import { pagePourEdition } from "@/lib/requetes";
export const metadata: Metadata = { title: "Paramètres" };
export default async function Page() {
  await exigerSuper();
  return <FormulairePage cle="parametres" nom={PAGES.parametres.nom} groupes={PAGES.parametres.groupes} {...await pagePourEdition("parametres")} />;
}
