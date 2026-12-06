import { ClientOnly } from "@/components/shell/ClientOnly";
import { NovaLanding } from "@/components/landing/NovaLanding";

export default function Home() {
  return (
    <ClientOnly label="NovaStar">
      <NovaLanding />
    </ClientOnly>
  );
}
