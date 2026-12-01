"use client";

import { createContext, useContext } from "react";
import type { AuthClient, Viewer } from "@/lib/auth/client";

export type AuthContextValue = { client: AuthClient; viewer: Viewer };

export const AuthContext = createContext<AuthContextValue | null>(null);

function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("Auth hooks need <AuthProvider> (app/layout.tsx).");
  return ctx;
}

export const useAuthClient = (): AuthClient => useAuthContext().client;
export const useViewer = (): Viewer => useAuthContext().viewer;
