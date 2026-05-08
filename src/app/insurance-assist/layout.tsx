import { InsuranceAssistMockProvider } from "@/context/insurance-assist-mock-context";

export const metadata = {
  title: "Insurance Assist · ClinicBridge",
  description:
    "Prepare carrier portal submissions from CRM exports — ClinicBridge does not replace clinic billing.",
};

export default function InsuranceAssistLayout({ children }: { children: React.ReactNode }) {
  return <InsuranceAssistMockProvider>{children}</InsuranceAssistMockProvider>;
}
