import { IntakeView } from "../views";

// Rendered in the browser from the shared factory store (see the (cluster) layout).
export const instant = false;

export const metadata = { title: "Factory intake" };

export default function Page() {
  return <IntakeView />;
}
