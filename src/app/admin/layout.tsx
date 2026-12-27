import type { Metadata } from "next";
export const metadata: Metadata = { title: { default: "Rédaction | MAGANA", template: "%s | Rédaction MAGANA" }, robots: { index: false, follow: false } };
export default function Admin({ children }: { children: React.ReactNode }) { return children; }
