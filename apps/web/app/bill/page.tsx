import { ClientOnly } from "@/components/shell/ClientOnly";
import { BillPlan } from "@/components/bill/BillPlan";

export const metadata = { title: "Bill to plan" };

export default function Page() {
  return (
    <ClientOnly label="Bill to plan">
      <BillPlan />
    </ClientOnly>
  );
}
