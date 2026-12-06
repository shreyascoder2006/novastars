import { ClientOnly } from "@/components/shell/ClientOnly";
import { FlowWorkspace } from "@/components/flow/FlowWorkspace";

export const metadata = { title: "Line flow" };

export default function FlowPage() {
  return (
    <ClientOnly>
      <FlowWorkspace />
    </ClientOnly>
  );
}
