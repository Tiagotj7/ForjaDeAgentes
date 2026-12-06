import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forja de Agentes",
  description: "Gere o script para instalar seu agente Hermes com Telegram em uma VPS. Guia não oficial.",
};

export const viewport: Viewport = { themeColor: "#060a11" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
