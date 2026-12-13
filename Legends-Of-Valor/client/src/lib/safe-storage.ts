// Browser storage is not guaranteed. A full per-site quota (Opera GX and other
// browsers cap it), a private window, or a policy that blocks site data makes
// every localStorage call throw. A throw used to abort whatever the app was
// doing — equipping an item, refreshing the inventory — and the inventory
// refresh fell back to an older cached snapshot, which looked like items
// vanishing from the bag. These helpers keep a storage failure from breaking
// game state: the app simply runs without the local cache.
export function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Cache only — the server copy stays authoritative.
  }
}

export function storageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Nothing to do: the entry is unreachable either way.
  }
}

export function sessionSet(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Cache only.
  }
}
