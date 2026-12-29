import "./globals.css";

export const metadata = {
  title: "Budget Mensuel — FCFA",
  description:
    "Suivi de budget personnel et familial en FCFA : revenus, dépenses, charges fixes, objectifs d'épargne.",
  applicationName: "Budget Mensuel",
  appleWebApp: {
    capable: true,
    title: "Budget Mensuel",
    statusBarStyle: "default",
  },
  other: {
    "apple-mobile-web-app-capable": "yes",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1e3c72",
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
