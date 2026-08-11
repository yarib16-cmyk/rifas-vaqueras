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
  description: "Rifas con sangre vaquera y corazon ranchero",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body
        className={`${rye.variable} ${inter.variable} bg-mezquite/20 font-sans`}
      >
        <div className="mx-auto min-h-screen max-w-md bg-pergamino shadow-2xl">
          {children}
        </div>
      </body>
    </html>
  );
}