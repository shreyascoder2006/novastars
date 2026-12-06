import { ExchangeView } from "../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "CO₂ exchange" };

export default function Page() {
  return <ExchangeView />;
}
