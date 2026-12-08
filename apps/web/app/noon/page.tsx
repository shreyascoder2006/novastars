import { ClientOnly } from "@/components/shell/ClientOnly";
import { NoonDial } from "@/components/noon/NoonDial";

export const metadata = { title: "Noon Dial" };

export default function Page() {
  return (
    <ClientOnly label="Noon Dial">
      <NoonDial />
    </ClientOnly>
  );
}
