import type { Metadata } from "next";
import { Pirata_One, Crimson_Text } from "next/font/google";
import "./globals.css";
import Providers from "@/app/providers";

const pirata = Pirata_One({
  variable: "--font-pirata",
  weight: "400",
  subsets: ["latin"],
});

const crimson = Crimson_Text({
  variable: "--font-crimson",
  weight: ["400", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Grand Line Gacha — One Piece Pirate Ship Packs",
  description:
    "Sail the Grand Line and crack open barrels on a pirate ship to win graded card NFTs. Powered by Collector Crypt's gacha machine on Solana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${pirata.variable} ${crimson.variable} antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
