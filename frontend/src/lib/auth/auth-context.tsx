import React, { createContext, useContext, useState, useEffect } from "react";

export type UserRole = "admin" | "org_manager" | "engineer";
/** Convenience alias used by consuming routes */
export type Role = UserRole;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  initials: string;
}

export const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Admin",
  org_manager: "Organization Manager",
  engineer: "Quantum Engineer",
};

/** Returns true if `role` has access to the given `section`. */
export function canAccess(role: UserRole, section: "admin" | "billing" | "team"): boolean {
  switch (section) {
    case "admin":
      return role === "admin";
    case "billing":
      return role === "admin" || role === "org_manager";
    case "team":
      return role === "admin" || role === "org_manager";
    default:
      return false;
  }
}

export interface DemoAccount {
  name: string;
  email: string;
  role: UserRole;
  organization: string;
  initials: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: "Silicofeller Admin",
    email: "admin@silicofeller.com",
    role: "admin",
    organization: "Silicofeller Labs",
    initials: "SA",
  },
  {
    name: "Harshith Gude",
    email: "manager@quantumlabs.com",
    role: "org_manager",
    organization: "Quantum Labs",
    initials: "HG",
  },
  {
    name: "Eli Novak",
    email: "engineer@quantumlabs.com",
    role: "engineer",
    organization: "Quantum Labs",
    initials: "EN",
  },
];

interface AuthContextType {
  user: User | null;
  hydrated: boolean;
  signIn: (email: string, password?: string) => { ok: boolean; error?: string };
  signInAs: (role: UserRole) => void;
  signUp: (name: string, email: string, org: string, role?: UserRole) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = "silicofeller.auth.user";

const DEFAULT_USER: User = {
  id: "u_1",
  name: "Harshith Gude",
  email: "harshith@silicofeller.com",
  role: "org_manager",
  organization: "Gourmet Bistro Chain",
  initials: "HG",
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      } else {
        // Default session for seamless UX
        setUser(DEFAULT_USER);
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(DEFAULT_USER));
      }
    } catch (e) {
      console.error("Failed to read auth from localStorage", e);
    } finally {
      setHydrated(true);
    }
  }, []);

  const signIn = (email: string, _password?: string): { ok: boolean; error?: string } => {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return { ok: false, error: "Enter a valid email address" };
    }
    // Check against demo accounts first
    const demo = DEMO_ACCOUNTS.find((a) => a.email === email);
    const name = demo?.name ?? (email.split("@")[0].charAt(0).toUpperCase() + email.split("@")[0].slice(1));
    const newUser: User = {
      id: `u_${Date.now()}`,
      name,
      email,
      role: demo?.role ?? "org_manager",
      organization: demo?.organization ?? "Silicofeller Labs",
      initials: demo?.initials ?? email.slice(0, 2).toUpperCase(),
    };
    setUser(newUser);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newUser));
    return { ok: true };
  };

  const signInAs = (role: UserRole): void => {
    const demo = DEMO_ACCOUNTS.find((a) => a.role === role) ?? DEMO_ACCOUNTS[1];
    const newUser: User = {
      id: `u_${Date.now()}`,
      name: demo.name,
      email: demo.email,
      role: demo.role,
      organization: demo.organization,
      initials: demo.initials,
    };
    setUser(newUser);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newUser));
  };

  const signUp = async (name: string, email: string, org: string, role: UserRole = "engineer") => {
    const initials = name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
      
    const newUser: User = {
      id: `u_${Date.now()}`,
      name,
      email,
      role,
      organization: org || "Independent",
      initials: initials || "U",
    };
    setUser(newUser);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newUser));
  };

  const signOut = async () => {
    setUser(null);
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, hydrated, signIn, signInAs, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
