import { ClientOnly } from "@/components/shell/ClientOnly";
import { SettingsWorkspace } from "@/components/settings/SettingsWorkspace";

export const metadata = { title: "Settings" };

export default function Page() {
  return (
    <ClientOnly>
      <SettingsWorkspace />
    </ClientOnly>
  );
}
