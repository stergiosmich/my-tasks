import "./globals.css";

export const metadata = {
  title: "Εργασίες",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Εργασίες", statusBarStyle: "default" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f766e",
};

export default function RootLayout({ children }) {
  return (
    <html lang="el">
      <body>{children}</body>
    </html>
  );
}
