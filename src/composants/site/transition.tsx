"use client";
import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

/** « avance » et « recul » sont posés par les liens article précédent / suivant (transitionTypes). */
const EFFETS = { avance: "page-avance", recul: "page-recul", default: "page" };

/** Joue la transition quand l'adresse change ; l'en-tête et le pied, hors de ce cadre, restent en place. */
export function TransitionPage({ children }: { children: ReactNode }) {
  return <ViewTransition key={usePathname()} enter={EFFETS} exit={EFFETS} default="none"><div>{children}</div></ViewTransition>;
}
