import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/** false en el servidor y durante la hidratación; evita que el HTML difiera según preferencias del navegador. */
export function useHydrated() {
  return useSyncExternalStore(subscribe, () => true, () => false);
}
