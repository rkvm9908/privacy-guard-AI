import { useEffect, useState } from 'react'
import { AuthContext } from './auth-context'
import { supabase } from '../services/supabase'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return

    let mounted = true

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (!mounted) return

      setSession(newSession)
      setUser(newSession?.user ?? null)
      setLoading(false)
    })

    const initializeAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (!mounted) return

        if (error) {
          setSession(null)
          setUser(null)
        } else {
          setSession(data.session)
          setUser(data.session?.user ?? null)
        }
      } catch {
        if (!mounted) return

        setSession(null)
        setUser(null)
      } finally {
        if (mounted) {
          setLoading(false)
        }
      }
    }

    initializeAuth()

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  const register = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/dashboard`,
      },
    })
  }

  const login = async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    return supabase.auth.signInWithPassword({
      email,
      password,
    })
  }

  const logout = async () => {
    if (!supabase) {
      throw new Error('Supabase configuration is missing.')
    }

    const { error } = await supabase.auth.signOut()

    if (error) {
      throw error
    }

    setUser(null)
    setSession(null)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        isAuthenticated: Boolean(session?.access_token),
        isConfigured: Boolean(supabase),
        register,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}