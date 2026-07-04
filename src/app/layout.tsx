import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Falcons Builder — describe it, ship it",
  description: "An AI website builder: describe a site, generate it, edit by chat, publish.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
