import Link from "next/link";
export const BandeauApercu = ({ retour }: { retour: string }) => (
  <div role="status" style={{ position: "sticky", top: 0, zIndex: 50, background: "#fbf0d9", color: "#5c3a00", borderBottom: "1px solid #ebcf94", padding: "12px 24px", display: "flex", gap: "8px 20px", flexWrap: "wrap", alignItems: "center", font: "500 14px/1.4 system-ui, sans-serif" }}>
    <strong>Prévisualisation : non publié</strong><span>Cette page n'est visible que par la rédaction.</span>
    <Link href={retour} style={{ marginLeft: "auto", color: "#5c3a00", fontWeight: 700 }}>← Retour à l'édition</Link>
  </div>
);
