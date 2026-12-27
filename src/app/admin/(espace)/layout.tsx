import { Cadre } from "@/composants/admin/cadre";
import { Coque } from "@/composants/admin/coque";
import { exigerEditeur } from "@/lib/auth";
import { parametres } from "@/lib/requetes";
export default async function Espace({ children }: { children: React.ReactNode }) {
  const [u, p] = await Promise.all([exigerEditeur(), parametres()]);
  return <Cadre classe="espace"><Coque u={{ nom: u.nom, role: u.role }} issn={p.issn}>{children}</Coque></Cadre>;
}
