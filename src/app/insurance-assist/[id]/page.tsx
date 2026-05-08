import { InsuranceAssistDetailClient } from "@/components/insurance-assist/insurance-assist-detail-client";
import { getInsuranceTask } from "@/data";

interface PageProps {
  params: { id: string };
}

export function generateMetadata({ params }: PageProps) {
  const task = getInsuranceTask(params.id);
  return { title: `${task?.title ?? "Insurance Assist"} · ClinicBridge` };
}

export default function InsuranceAssistDetailPage({ params }: PageProps) {
  return <InsuranceAssistDetailClient taskId={params.id} />;
}
