import { Tete } from "@/composants/admin/cadre";
import { Onglets } from "@/composants/admin/onglets";
export default function Mise({ children }: { children: React.ReactNode }) { return <div className="page"><Tete titre="Paramètres" /><Onglets />{children}</div>; }
