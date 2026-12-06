import { ClientOnly } from "@/components/shell/ClientOnly";
import { MaintenanceWorkspace } from "@/components/maintenance/MaintenanceWorkspace";

export const metadata = { title: "Maintenance decision" };

export default function MaintenancePage() {
  return (
    <ClientOnly>
      <MaintenanceWorkspace />
    </ClientOnly>
  );
}
