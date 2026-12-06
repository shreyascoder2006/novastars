import { ClientOnly } from "@/components/shell/ClientOnly";
import { EnergyWorkspace } from "@/components/energy/EnergyWorkspace";

export const metadata = { title: "Energy" };

export default function EnergyPage() {
  return (
    <ClientOnly>
      <EnergyWorkspace />
    </ClientOnly>
  );
}
