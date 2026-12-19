import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import "./globals.css";
import "./landing.css";
import "./auth.css";
import "./crm.css";
import "./discovery.css";
import "./outreach.css";
import "./mailbox.css";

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
