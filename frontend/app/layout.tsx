import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "@fontsource/plus-jakarta-sans/latin-700.css";
import "@fontsource/playfair-display/latin-700-italic.css";
import "./globals.css";
import "./landing.css";

import "./crm.css";
import "./discovery.css";
import "./outreach.css";
import "./mailbox.css";
import "./brand.css";
import "./flight.css";

export const metadata: Metadata = {
  title: "LeadPilot AI",
  description: "Research the right businesses, manage your pipeline, and keep every decision grounded in evidence.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
