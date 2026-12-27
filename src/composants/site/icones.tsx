export const Logo = ({ taille = 44 }: { taille?: number }) => (
  <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 48 48" fill="none" stroke="#B7411A" strokeWidth="3.5">
    <path d="M3 39V9L24 30 45 9V39L34 28M14 28 3 39M11 6 24 19 37 6M12 40 18 34 24 40 30 34 36 40" />
    <path d="m24 4 4 4-4 4-4-4Z" fill="#B7411A" />
  </svg>
);
export const Loupe = ({ taille = 22 }: { taille?: number }) => (
  <svg aria-hidden="true" width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="10" r="7.5" /><path d="m16 16 6 6" /></svg>
);
export const Livre = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M12 6Q8 3 2 5V19Q8 17 12 20Q16 17 22 19V5Q16 3 12 6V20" /></svg>
);
export const Reseau = () => (
  <svg aria-hidden="true" width="56" height="56" viewBox="0 0 48 48" fill="none" stroke="#B23D17" strokeWidth="1.8" style={{ flex: "none" }}>
    <circle cx="24" cy="9" r="5" /><circle cx="9" cy="35" r="5" /><circle cx="39" cy="35" r="5" />
    <path d="M18 10Q6 14 7 27m23-17q12 4 11 17M16 40q8 5 16 0M15 19h18v10h-8l-5 5v-5h-5Z" />
  </svg>
);
