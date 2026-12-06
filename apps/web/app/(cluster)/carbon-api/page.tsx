import { CarbonApiView } from "../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "Carbon API" };

export default function Page() {
  return <CarbonApiView />;
}
