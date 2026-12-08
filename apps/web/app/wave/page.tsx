import { ClientOnly } from "@/components/shell/ClientOnly";
import { NoonWave } from "@/components/wave/NoonWave";

export const metadata = { title: "Noon Wave" };

export default function Page() {
  return (
    <ClientOnly label="Noon Wave">
      <NoonWave />
    </ClientOnly>
  );
}
