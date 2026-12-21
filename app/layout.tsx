
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TRIBUNE.",
  description:
    "Espace de discussions consacré aux mouvements sociaux, aux mobilisations citoyennes et aux témoignages.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
