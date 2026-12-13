// This is a static version of the game context for GitHub Pages
// It uses localStorage instead of an API to persist data

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import type { Account, InventoryItem, Item } from "@shared/schema";
import { ALL_ITEMS } from "./items-data";
import { useToast } from "@/hooks/use-toast";
import { API_BASE_URL, setStoredToken, clearStoredToken, getAuthHeaders } from "./queryClient";
import { storageGet, storageSet, storageRemove, sessionSet } from "./safe-storage";

interface GameContextType {
  account: Account | null;
  inventory: InventoryItem[];
  isLoading: boolean;
  setAccount: (account: Account | null) => void;
  setInventory: (inventory: InventoryItem[]) => void;
  addToInventory: (item: Item) => Promise<{ success: boolean; error?: string }>;
  spendGold: (amount: number) => boolean;
  addGold: (amount: number) => void;
  logout: () => void;
  login: (username: string, password: string, role: "player" | "admin", race?: string, gender?: string, startingEggElement?: string) => Promise<{ account: Account | null; error?: string; needsRaceSelection?: boolean }>;
  refreshInventory: () => Promise<void>;
  refetchAccount: () => Promise<void>;
}

const GameContext = createContext<GameContextType | null>(null);

const SESSION_KEY = "lov_session";
const ACCOUNT_STORAGE_PREFIX = "lov_account_";
const INVENTORY_STORAGE_PREFIX = "lov_inventory_";

// Mock global data for "online" simulation on GitHub Pages
const GLOBAL_ACCOUNTS_KEY = "lov_global_accounts";
const GLOBAL_CHALLENGES_KEY = "lov_global_challenges";

export function GameProvider({ children }: { children: ReactNode }) {
  const [account, setAccountState] = useState<Account | null>(null);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Helper to sync local account to "global" mock storage
  const syncToGlobal = (acc: Account) => {
    let globalAccounts: any[] = [];
    try {
      globalAccounts = JSON.parse(storageGet(GLOBAL_ACCOUNTS_KEY) || "[]");
    } catch {
      globalAccounts = [];
    }
    const index = globalAccounts.findIndex((a: any) => a.username === acc.username);
    if (index > -1) {
      globalAccounts[index] = acc;
    } else {
      globalAccounts.push(acc);
    }
    storageSet(GLOBAL_ACCOUNTS_KEY, JSON.stringify(globalAccounts));
  };

  // The cached bag is only a fallback for a first load with no network. It must
  // never replace a list that already came from the server: a failed refresh
  // used to overwrite the live bag with an older snapshot, which read as items
  // disappearing after an equip.
  const useCachedInventory = useCallback((username: string) => {
    setInventory((current) => {
      if (current.length > 0) return current;
      const savedInventory = storageGet(INVENTORY_STORAGE_PREFIX + username);
      if (!savedInventory) return current;
      try {
        return JSON.parse(savedInventory) as InventoryItem[];
      } catch {
        return current;
      }
    });
  }, []);

  const loadAccountData = async (username: string) => {
    const savedAccount = storageGet(ACCOUNT_STORAGE_PREFIX + username);
    
    if (savedAccount) {
      const cachedAcc = JSON.parse(savedAccount);
      setAccountState(cachedAcc);
      syncToGlobal(cachedAcc);
      
      // Fetch fresh account data from server to ensure base/inventory is up to date
      try {
        const accountResponse = await fetch(`${API_BASE_URL}/api/accounts/${cachedAcc.id}`, {
          credentials: "include",
          headers: { ...getAuthHeaders() },
        });
        if (accountResponse.ok) {
          const freshAccount = await accountResponse.json();
          setAccountState(freshAccount);
          storageSet(ACCOUNT_STORAGE_PREFIX + username, JSON.stringify(freshAccount));
          syncToGlobal(freshAccount);
        }
      } catch (error) {
        console.error("Failed to fetch fresh account data:", error);
      }
      
      // Fetch inventory from API
      try {
        const response = await fetch(`${API_BASE_URL}/api/accounts/${cachedAcc.id}/inventory`, {
          credentials: "include",
          headers: { ...getAuthHeaders() },
        });
        if (response.ok) {
          const data = await response.json();
          setInventory(data);
          storageSet(INVENTORY_STORAGE_PREFIX + username, JSON.stringify(data));
        }
      } catch (error) {
        console.error("Failed to load inventory from API:", error);
        useCachedInventory(username);
      }
    }
  };

  useEffect(() => {
    const savedSession = storageGet(SESSION_KEY);
    if (savedSession) {
      try {
        const { username } = JSON.parse(savedSession);
        loadAccountData(username);
      } catch (e) {
        storageRemove(SESSION_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  // A rejected session token must not leave the app half-logged-in: drop the
  // cached account and send the player back to the login screen with a reason.
  useEffect(() => {
    const onUnauthorized = () => {
      if (!storageGet(SESSION_KEY)) return;
      storageRemove(SESSION_KEY);
      setAccountState(null);
      setInventory([]);
      // Let the caller's own error toast land first, then replace it with the
      // one message that tells the player what to do about it.
      setTimeout(() => {
        toast({
          title: "Session expired",
          description: "Please log in again.",
          variant: "destructive",
        });
      }, 0);
    };
    window.addEventListener("lov:unauthorized", onUnauthorized);
    return () => window.removeEventListener("lov:unauthorized", onUnauthorized);
  }, [toast]);

  const setAccount = useCallback((acc: Account | null) => {
    setAccountState(acc);
    if (acc) {
      storageSet(SESSION_KEY, JSON.stringify({ username: acc.username }));
      storageSet(ACCOUNT_STORAGE_PREFIX + acc.username, JSON.stringify(acc));
      syncToGlobal(acc);
    } else {
      storageRemove(SESSION_KEY);
    }
  }, []);

  const login = useCallback(async (username: string, _password: string, role: "player" | "admin", race?: string, gender?: string, startingEggElement?: string) => {
    try {
      // Try API login first
      const response = await fetch(`${API_BASE_URL}/api/accounts/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password: _password, role, race, gender, startingEggElement }),
        credentials: "include",
      });

      if (response.ok) {
        const data = await response.json();
        // Store JWT token in localStorage for cross-origin Authorization header auth
        if (data.token) {
          setStoredToken(data.token);
        }
        const { token: _tok, ...acc } = data;
        setAccount(acc);
        storageSet(SESSION_KEY, JSON.stringify({ username: acc.username }));
        storageSet(ACCOUNT_STORAGE_PREFIX + acc.username, JSON.stringify(acc));
        sessionSet('lov_just_logged_in', 'true');
        syncToGlobal(acc);
        // Load inventory immediately so gear is usable without a page reload
        try {
          const invRes = await fetch(`${API_BASE_URL}/api/accounts/${acc.id}/inventory`, {
            credentials: "include",
            headers: { ...getAuthHeaders() },
          });
          if (invRes.ok) {
            const inv = await invRes.json();
            setInventory(inv);
            storageSet(INVENTORY_STORAGE_PREFIX + acc.username, JSON.stringify(inv));
          }
        } catch (e) {
          console.error("Failed to load inventory after login:", e);
        }
        return { account: acc };
      }

      const errorData = await response.json();
      
      // Check if race/gender is required for new account
      if (response.status === 400 && errorData.error === "Race and gender required") {
        return { account: null, needsRaceSelection: true };
      }

      return { account: null, error: errorData.message || errorData.error || "Login failed" };
    } catch (error: any) {
      console.error("Login network error:", error);
      const msg = error?.message?.includes("Failed to fetch")
        ? "Cannot reach the game server. Please try again in a moment."
        : (error?.message || "Login failed — server unreachable");
      return { account: null, error: msg };
    }
  }, [setAccount]);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/api/accounts/logout`, {
        method: "POST",
        credentials: "include",
        headers: { ...getAuthHeaders() },
      });
    } catch (e) {
      console.error("Logout API failed", e);
    }
    clearStoredToken();
    storageRemove(SESSION_KEY);
    setAccountState(null);
    setInventory([]);
  }, []);

  const refreshInventory = useCallback(async () => {
    if (!account) return;
    let fresh: InventoryItem[] | null = null;
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/${account.id}/inventory`, {
        credentials: "include",
        headers: { ...getAuthHeaders() },
      });
      if (response.ok) {
        fresh = await response.json();
      }
    } catch (error) {
      console.error("Failed to refresh inventory:", error);
    }
    if (fresh) {
      setInventory(fresh);
      storageSet(INVENTORY_STORAGE_PREFIX + account.username, JSON.stringify(fresh));
      return;
    }
    useCachedInventory(account.username);
  }, [account, useCachedInventory]);

  const refetchAccount = useCallback(async () => {
    if (!account) return;
    try {
      const response = await fetch(`${API_BASE_URL}/api/accounts/${account.id}`, {
        credentials: "include",
        headers: { ...getAuthHeaders() },
      });
      if (response.ok) {
        const freshAccount = await response.json();
        setAccountState(freshAccount);
        storageSet(ACCOUNT_STORAGE_PREFIX + freshAccount.username, JSON.stringify(freshAccount));
        syncToGlobal(freshAccount);
      }
    } catch (error) {
      console.error("Failed to refetch account:", error);
    }
  }, [account]);

  const spendGold = useCallback((amount: number): boolean => {
    if (!account || account.gold < amount) return false;
    const newAccount = { ...account, gold: account.gold - amount };
    setAccount(newAccount);
    return true;
  }, [account, setAccount]);

  const addGold = useCallback((amount: number) => {
    if (!account) return;
    const newAccount = { ...account, gold: account.gold + amount };
    setAccount(newAccount);
  }, [account, setAccount]);

  const addToInventory = useCallback(async (item: Item): Promise<{ success: boolean; error?: string }> => {
    if (!account || account.gold < item.price) return { success: false, error: "Not enough gold" };
    
    try {
      // Server prices and charges the item; the client only names it.
      const res = await fetch(`${API_BASE_URL}/api/shop/buy`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getAuthHeaders() },
        body: JSON.stringify({ itemId: item.id }),
        credentials: "include",
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.error || "Purchase failed";
        console.error(msg);
        return { success: false, error: msg };
      }

      // Update local state with the server's authoritative gold value
      const newAccount = { ...account, gold: typeof data.gold === "number" ? data.gold : account.gold - item.price };
      setAccount(newAccount);
      if (data.item) setInventory(prev => [...prev, data.item]);

      return { success: true };
    } catch (error: any) {
      console.error("Error purchasing item:", error);
      return { success: false, error: error?.message || "Unexpected error" };
    }
  }, [account, setAccount]);

  return (
    <GameContext.Provider
      value={{
        account,
        inventory,
        isLoading,
        setAccount,
        setInventory: (inv) => {
          setInventory(inv);
          if (account) storageSet(INVENTORY_STORAGE_PREFIX + account.username, JSON.stringify(inv));
        },
        addToInventory,
        spendGold,
        addGold,
        logout,
        login,
        refreshInventory,
        refetchAccount,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error("useGame must be used within a GameProvider");
  }
  return context;
}
