import { Suspense } from "react";
import Routers from "@/page/routers/Routers";

export default function Home() {
  return (
    <Suspense fallback={<p className="p-4">Loading...</p>}>
      <Routers />
    </Suspense>
  );
}
