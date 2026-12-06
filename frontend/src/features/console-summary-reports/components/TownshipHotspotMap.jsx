import { lazy, Suspense } from "react";
import { cn } from "@/lib/utils";

const TownshipHotspotMapImpl = lazy(() => import("./TownshipHotspotMapImpl"));

export default function TownshipHotspotMap(props) {
  return (
    <Suspense
      fallback={
        <div
          className={cn("h-full w-full animate-pulse rounded-xl bg-muted", props.className)}
          aria-hidden
        />
      }
    >
      <TownshipHotspotMapImpl {...props} />
    </Suspense>
  );
}
