import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Studio Nova",
  description: "Multidisciplinary design practice for bold, human-first brands.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
