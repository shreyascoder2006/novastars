import { DealView } from "../../../../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "CO₂ deal" };

export default function Page() {
  return <DealView />;
}
