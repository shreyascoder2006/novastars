import { ClientOnly } from "@/components/shell/ClientOnly";
import { Today } from "@/components/today/Today";

export const metadata = { title: "Today" };

export default function Page() {
  return (
    <ClientOnly label="Today">
      <Today />
    </ClientOnly>
  );
}
