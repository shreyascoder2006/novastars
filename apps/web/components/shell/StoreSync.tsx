"use client";

import { useEffect } from "react";
import { usePlantStore } from "@/lib/store";
import { startSync } from "@/lib/sync";

const KEY = "noonshift-demo-v1";

/**
 * Hydrates the persisted demo state, keeps tabs of this browser in step through storage
 * events, and starts the server sync that carries changes to other devices.
 */
export function StoreSync() {
  useEffect(() => {
    let stop: () => void = () => undefined;
    void Promise.resolve(usePlantStore.persist.rehydrate()).then(() => {
      stop = startSync();
    });
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) void usePlantStore.persist.rehydrate();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      stop();
    };
  }, []);
  return null;
}
