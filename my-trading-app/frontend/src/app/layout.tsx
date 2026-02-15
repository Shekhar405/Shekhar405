import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css"; // Ensure this file exists or remove this line

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Zerodha Automated Trader",
  description: "Real-time trading with stop-loss protection",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
