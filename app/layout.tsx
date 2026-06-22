import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "RidePay — Instant Transit Payments on Celo",
  description:
    "RidePay lets keke & okada drivers in Nigeria accept instant stablecoin payments from riders via MiniPay. No bank delays, no fake transfer screenshots.",
  keywords: ["RidePay", "MiniPay", "Celo", "Nigeria", "payments", "keke", "transit"],
  authors: [{ name: "RidePay" }],
  manifest: "/manifest.json",
  openGraph: {
    title: "RidePay — Instant Transit Payments",
    description: "Accept USDT payments from riders in seconds. Powered by Celo + MiniPay.",
    type: "website",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#090909",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-[#090909]">{children}</body>
    </html>
  );
}
