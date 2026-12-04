import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UMKM SMART AI",
  description: "Asisten pengelolaan dan pengembangan UMKM",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
