import { ConsentView } from "../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "Consent ledger" };

export default function Page() {
  return <ConsentView />;
}
