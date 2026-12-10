import type { Viewport } from "next";

import "./globals.css";
import { AuthSessionProvider } from "@/components/providers/AuthSessionProvider";

// resizes-content: pe Android, tastatura micșorează pagina (ca în aplicațiile native),
// deci câmpul de scriere din mesagerie rămâne vizibil deasupra ei.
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
    <html lang="en">
      <body>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}