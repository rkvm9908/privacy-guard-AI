import { useEffect, useState } from 'react'
import { AuthContext } from './auth-context'
import { supabase } from '../services/supabase'

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return undefined

    let mounted = true

    const applySession = (nextSession) => {
      if (!mounted) return
      setSession(nextSession ?? null)
      setUser(nextSession?.user ?? null)
      setLoading(false)
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      applySession(nextSession)
    })

    const restoreSession = async () => {
      try {
        const {
          data: { session: restoredSession },
          error,
        } = await supabase.auth.getSession()

        if (error) throw error
        applySession(restoredSession)
      } catch {
        applySession(null)
      }
    }

    restoreSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const register = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
      },
    })
  }

  const login = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
  }

  const signInWithGoogle = async (redirectPath = '/dashboard') => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    const safePath =
      typeof redirectPath === 'string' &&
      redirectPath.startsWith('/') &&
      !redirectPath.startsWith('//')
        ? redirectPath
        : '/dashboard'

    const redirectTo = new URL(
      safePath,
      window.location.origin,
    ).toString()

    return await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { prompt: 'select_account' },
      },
    })
  }

  const logout = async () => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  const value = {
    user,
    session,
    loading,
    isAuthenticated: Boolean(session?.access_token && user),
    isConfigured: Boolean(supabase),
    register,
    login,
    signInWithGoogle,
    logout,
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}
