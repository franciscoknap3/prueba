import type { Metadata, Viewport } from "next";
import "./globals.css";
import { APP_NAME, APP_TAGLINE, appUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()),
  title: { default: `${APP_NAME} · ${APP_TAGLINE}`, template: `%s · ${APP_NAME}` },
  description: "Agenda online para profesionales y comercios: tus clientes reservan, pagan la seña con Mercado Pago y el turno queda confirmado. Chau plantones.",
  applicationName: APP_NAME,
  openGraph: { type: "website", siteName: APP_NAME, locale: "es_AR", url: appUrl() },
  twitter: { card: "summary_large_image" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = { themeColor: "#F6F5F1", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
