import type { Metadata, Viewport } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["600", "700", "800"], display: "swap" });

export const metadata: Metadata = {
  title: { default: "Trix Pro · Gestão para prestadores de serviço", template: "%s | Trix Pro" },
  description: "Trix Pro, da Trix Tech: orçamentos, agenda, clientes e financeiro para prestadores de serviço de casa, carro, beleza, saúde e bem-estar.",
};

export const viewport: Viewport = { themeColor: "#0a1a33" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        {children}
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
