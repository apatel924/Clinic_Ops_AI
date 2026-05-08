import { LabOrdersMockProvider } from "@/context/lab-orders-mock-context";

export default function LabOrdersLayout({ children }: { children: React.ReactNode }) {
  return <LabOrdersMockProvider>{children}</LabOrdersMockProvider>;
}
