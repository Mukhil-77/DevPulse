import "./globals.css";
import type { ReactNode } from "react";
export const metadata = { title: "DevPulse", description: "Paste a GitHub profile link and explore the developer behind it." };
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700&display=swap" /></head>
      <body>{children}</body>
    </html>
  );
}
