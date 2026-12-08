import { ClientOnly } from "@/components/shell/ClientOnly";
import { SunScan } from "@/components/sunscan/SunScan";

export const metadata = { title: "SunScan solar inspection" };

export default function Page() {
  return (
    <ClientOnly label="SunScan">
      <SunScan />
    </ClientOnly>
  );
}
