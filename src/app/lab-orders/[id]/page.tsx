import { LabOrderDetailClient } from "@/components/lab-orders/lab-order-detail-client";
import { getLabOrder } from "@/data/lab-orders";
import { redoRemakeTasks } from "@/data/redos";

interface PageProps {
  params: { id: string };
}

export function generateMetadata({ params }: PageProps) {
  const lab = getLabOrder(params.id);
  const redo = redoRemakeTasks.find((r) => r.id === params.id);
  const title = lab?.title ?? redo?.title ?? "Lab order";
  return { title: `${title} · ClinicBridge` };
}

export default function LabOrderDetailPage({ params }: PageProps) {
  const id = params.id;
  const lab = getLabOrder(id);
  return <LabOrderDetailClient labOrderId={lab ? id : undefined} redoId={lab ? undefined : id} />;
}
