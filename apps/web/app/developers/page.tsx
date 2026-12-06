import { ClientOnly } from "@/components/shell/ClientOnly";
import { DevelopersWorkspace } from "@/components/developers/DevelopersWorkspace";

export const metadata = { title: "Developers" };

export default function Page() {
  return (
    <ClientOnly>
      <DevelopersWorkspace />
    </ClientOnly>
  );
}
