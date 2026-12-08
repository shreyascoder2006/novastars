import { ClientOnly } from "@/components/shell/ClientOnly";
import { BillXray } from "@/components/xray/BillXray";

export const metadata = { title: "Bill X-ray" };

export default function Page() {
  return (
    <ClientOnly label="Bill X-ray">
      <BillXray />
    </ClientOnly>
  );
}
