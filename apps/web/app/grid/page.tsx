import { Suspense } from "react";
import { GridView } from "@/nova/views/GridView";
import { Loading } from "@/nova/ui";

export const metadata = { title: "Microgrid optimiser" };

export default function Page() {
  return (
    <Suspense fallback={<div className="mx-auto w-full max-w-[1500px] px-6"><Loading label="Loading the microgrid optimiser" /></div>}>
      <GridView />
    </Suspense>
  );
}
