import { ClientOnly } from "@/components/shell/ClientOnly";
import { FleetWorkspace } from "@/components/fleet/FleetWorkspace";

export const metadata = { title: "Machines and devices" };

export default function Page() {
  return (
    <ClientOnly>
      <FleetWorkspace />
    </ClientOnly>
  );
}
