import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AuditRooms - Horror Website Auditing",
  description: "Automated website security, accessibility, and performance auditing with a horror-themed 3D experience.",
  keywords: ["web audit", "security", "accessibility", "performance", "horror game"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-horror antialiased bg-dungeon-darker text-gray-100">
        {children}
      </body>
    </html>
  );
}
