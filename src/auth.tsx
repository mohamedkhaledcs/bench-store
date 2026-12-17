import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { currentUser, signIn as apiSignIn, signOut as apiSignOut, signUp as apiSignUp } from './api'
import type { User } from './types'

type Ctx = {
  user: User | null
  signIn: (email: string, password: string) => Promise<User>
  signUp: (name: string, email: string, password: string) => Promise<User>
  signOut: () => void
}

const C = createContext<Ctx>(null!)
export const useAuth = () => useContext(C)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => currentUser())
  useEffect(() => { setUser(currentUser()) }, [])
  const v = useMemo<Ctx>(() => ({
    user,
    signIn: async (email, password) => { const u = await apiSignIn(email, password); setUser(u); return u },
    signUp: async (name, email, password) => { const u = await apiSignUp(name, email, password); setUser(u); return u },
    signOut: () => { apiSignOut(); setUser(null) },
  }), [user])
  return <C.Provider value={v}>{children}</C.Provider>
}
