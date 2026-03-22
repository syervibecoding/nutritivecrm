import { createContext, useContext, useState, ReactNode } from "react";

interface MasterContextType {
  impersonatedUserId: string | null;
  impersonatedName: string | null;
  setImpersonation: (userId: string | null, name?: string | null) => void;
  clearImpersonation: () => void;
}

const MasterContext = createContext<MasterContextType>({
  impersonatedUserId: null,
  impersonatedName: null,
  setImpersonation: () => {},
  clearImpersonation: () => {},
});

export function MasterProvider({ children }: { children: ReactNode }) {
  const [impersonatedUserId, setImpersonatedUserId] = useState<string | null>(null);
  const [impersonatedName, setImpersonatedName] = useState<string | null>(null);

  const setImpersonation = (userId: string | null, name?: string | null) => {
    setImpersonatedUserId(userId);
    setImpersonatedName(name ?? null);
  };

  const clearImpersonation = () => {
    setImpersonatedUserId(null);
    setImpersonatedName(null);
  };

  return (
    <MasterContext.Provider value={{ impersonatedUserId, impersonatedName, setImpersonation, clearImpersonation }}>
      {children}
    </MasterContext.Provider>
  );
}

export const useMaster = () => useContext(MasterContext);
