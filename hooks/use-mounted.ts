import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

// False during server rendering and hydration, true once running in the
// browser. For UI that depends on client-only state (e.g. the next-themes
// theme), without setting state inside an effect.
export function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}
