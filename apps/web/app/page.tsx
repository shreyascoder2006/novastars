import { ClientOnly } from "@/components/shell/ClientOnly";
import { Landing } from "@/components/landing/Landing";

export default function Home() {
  return (
    <ClientOnly label="NovaStar">
      <Landing />
    </ClientOnly>
  );
}
