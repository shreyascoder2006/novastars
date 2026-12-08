import { ClientOnly } from "@/components/shell/ClientOnly";
import { Blackout } from "@/components/blackout/Blackout";

export const metadata = { title: "Blackout" };

export default function Page() {
  return (
    <ClientOnly label="Blackout">
      <Blackout />
    </ClientOnly>
  );
}
