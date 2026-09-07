import { Rye, Inter } from "next/font/google";
import "./globals.css";
import PieSitio from "@/app/components/PieSitio";
import PieCondicional from "@/app/components/PieCondicional";
import WhatsAppFlotante from "@/app/components/WhatsAppFlotante";
import BotonMisBoletos from "@/app/components/BotonMisBoletos";

const rye = Rye({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-rye",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata = {
  title: "Rifas Vaqueras",
  description: "Rifas con sangre vaquera y corazon ranchero",
  icons: {
    icon: "/icono.png",
    apple: "/icono.png",
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Rifas Vaqueras",
  },
  openGraph: {
    title: "Rifas Vaqueras",
    description: "Rifas con sangre vaquera y corazon ranchero",
    type: "website",
    locale: "es_MX",
    images: [
      {
        url: "/logo.webp",
        width: 1254,
        height: 1254,
        alt: "Rifas Vaqueras",
      },
    ],
  },
};
export const viewport = {
  themeColor: "#3E2A1B",
};
export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body
        className={`${rye.variable} ${inter.variable} bg-mezquite/20 font-sans`}
      >
         <div className="mx-auto flex min-h-screen max-w-md flex-col bg-pergamino shadow-2xl md:[&:has(.marco-admin)]:max-w-none">
          <div className="flex-1">{children}</div>
          <PieCondicional>
            <PieSitio />
      <WhatsAppFlotante />
            <BotonMisBoletos />
          </PieCondicional>
        </div>
      </body>
    </html>
  );
}