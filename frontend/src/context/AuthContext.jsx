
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

    const initializeSession = async () => {
      try {
        const {
          data: { session: currentSession },
          error,
        } = await supabase.auth.getSession()

        if (error) throw error

        if (mounted) {
          setSession(currentSession ?? null)
          setUser(currentSession?.user ?? null)
          setLoading(false)
        }
      } catch {
        if (mounted) {
          setSession(null)
          setUser(null)
          setLoading(false)
        }
      }
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return

      setSession(nextSession ?? null)
      setUser(nextSession?.user ?? null)
      setLoading(false)
    })

    initializeSession()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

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

    const redirectUrl = new URL(safePath, window.location.origin)

    if (redirectUrl.origin !== window.location.origin) {
      redirectUrl.pathname = '/dashboard'
      redirectUrl.search = ''
      redirectUrl.hash = ''
    }

    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl.toString(),
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    })
  }

  const login = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })
  }

  const register = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return supabase.auth.signUp({
      email: email.trim(),
      password,
    })
  }

  const logout = async () => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    const { error } = await supabase.auth.signOut()

    if (error) throw error

    setUser(null)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAuthenticated: Boolean(session?.access_token && user),
        isConfigured: Boolean(supabase),
        login,
        register,
        signInWithGoogle,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
