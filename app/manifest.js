export default function manifest() {
  return {
    name: "Budget Mensuel — FCFA",
    short_name: "Budget FCFA",
    description:
      "Suivi de budget personnel et familial en FCFA : revenus, dépenses, charges fixes, objectifs d'épargne.",
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f2f5fc",
    theme_color: "#1e3c72",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
