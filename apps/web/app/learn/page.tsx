import { ClientOnly } from "@/components/shell/ClientOnly";
import { LearnWorkspace } from "@/components/learn/LearnWorkspace";

export const metadata = { title: "Learn" };

export default function LearnPage() {
  return (
    <ClientOnly>
      <LearnWorkspace />
    </ClientOnly>
  );
}
