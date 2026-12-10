import type { Viewport } from "next";
import { Inter } from "next/font/google";

import "./globals.css";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";

// resizes-content: pe Android, tastatura micșorează pagina (ca în aplicațiile native),
// deci câmpul de scriere din mesagerie rămâne vizibil deasupra ei.
// Pe Apple se folosește fontul de sistem (SF Pro); în rest, Inter (încărcat aici).
const inter = Inter({ subsets: ["latin", "latin-ext"], variable: "--font-inter", display: "swap" });

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}