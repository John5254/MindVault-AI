import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { emptyVault, loadVault, persistVault, type VaultData } from "@/lib/vault-storage";
type VaultContext = {
  data: VaultData;
  loading: boolean;
  error: string;
  saving: boolean;
  update: (change: (current: VaultData) => VaultData) => Promise<boolean>;
  reload: () => void;
};
const Context = createContext<VaultContext | null>(null);
export function VaultProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState(emptyVault);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const latest = useRef(data);
  const pending = useRef(false);
  const reload = () => {
    setLoading(true);
    setError("");
    loadVault()
      .then((value) => {
        latest.current = value;
        setData(value);
      })
      .catch(() =>
        setError("Your local vault could not be opened. Allow browser storage and try again."),
      )
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    reload();
  }, []);
  async function update(change: (current: VaultData) => VaultData) {
    if (loading || error || pending.current) {
      toast.error("Your vault is not ready. Please try again.");
      return false;
    }
    pending.current = true;
    setSaving(true);
    const next = change(latest.current);
    try {
      await persistVault(next);
      latest.current = next;
      setData(next);
      return true;
    } catch {
      toast.error("Could not save. Your browser storage may be full or unavailable.");
      return false;
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }
  return (
    <Context.Provider value={{ data, loading, error, saving, update, reload }}>
      {children}
    </Context.Provider>
  );
}
export function useVault() {
  const value = useContext(Context);
  if (!value) throw new Error("VaultProvider is required");
  return value;
}
