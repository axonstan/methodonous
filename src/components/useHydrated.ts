import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/** False in the server HTML and during hydration, true afterwards. */
export const useHydrated = () => useSyncExternalStore(subscribe, () => true, () => false);
