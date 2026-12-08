import { ClientOnly } from "@/components/shell/ClientOnly";
import { PlantAutopilot } from "@/components/autopilot/PlantAutopilot";

export const metadata = { title: "Autopilot" };

export default function Page() {
  return (
    <ClientOnly label="Autopilot">
      <PlantAutopilot />
    </ClientOnly>
  );
}
