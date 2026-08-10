import { Rye, Inter } from "next/font/google";
import "./globals.css";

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
  description: "Participa en nuestras rifas y gana grandes premios",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body className={`${rye.variable} ${inter.variable} font-sans`}>
        {children}
      </body>
    </html>
  );
}