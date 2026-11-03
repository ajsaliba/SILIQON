import { useEffect, useSyncExternalStore } from "react";
import { simulator, type SimSnapshot } from "./simulator";

/** Subscribe to the shared board simulation and keep its clock running. */
export function useSimulator(): SimSnapshot {
  useEffect(() => {
    simulator.start();
  }, []);
  return useSyncExternalStore(simulator.subscribe, simulator.getSnapshot);
}
