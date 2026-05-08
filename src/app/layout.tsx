import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/shell/app-shell";
import { DemoDocumentParseProvider } from "@/context/demo-document-parse-context";

export const metadata: Metadata = {
  title: "ClinicBridge",
  description:
    "Middleware for optical clinics. Automates lab orders, redos, insurance assist, and document workflows around the clinic CRM.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <DemoDocumentParseProvider>
          <AppShell>{children}</AppShell>
        </DemoDocumentParseProvider>
      </body>
    </html>
  );
}
