import { SimulateView } from "../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "What-if simulator" };

export default function Page() {
  return <SimulateView />;
}
