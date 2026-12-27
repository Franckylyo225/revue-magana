import { CadreSite } from "@/composants/site/cadre-site";
import { TransitionPage } from "@/composants/site/transition";

export default function MiseEnPage({ children }: { children: React.ReactNode }) { return <CadreSite><TransitionPage>{children}</TransitionPage></CadreSite>; }
