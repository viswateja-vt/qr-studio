
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

import type {
  Session,
  User as SupabaseUser,
} from '@supabase/supabase-js';

import { supabase } from '../lib/supabase';

export interface LocalUser {
  id: string;
  email: string;
  name: string;
  full_name?: string;
  company?: string;
  website?: string;
  phone?: string;
  bio?: string;
  createdAt: string;
  created_at?: string;
}

interface AuthContextValue {
  user: LocalUser | null;
  profile: LocalUser | null;
  session: Session | null;
  loading: boolean;

  refreshProfile: () => Promise<void>;

  signIn: (
    email: string,
    password: string
  ) => Promise<{
    error: Error | null;
  }>;

  signUp: (
    email: string,
    password: string
  ) => Promise<{
    error: Error | null;
  }>;

  signOut: () => Promise<{
    error: Error | null;
  }>;

  updateProfile: (
    updates: Partial<Pick<LocalUser, 'name' | 'email'>>
  ) => Promise<{
    error: Error | null;
  }>;
}

const AuthContext = createContext<
  AuthContextValue | undefined
>(undefined);

const SESSION_KEY = 'qr-studio-local-user';

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function mapSupabaseUser(
  supabaseUser: SupabaseUser
): LocalUser {
  const metadata = supabaseUser.user_metadata ?? {};

  return {
    id: supabaseUser.id,
    email: supabaseUser.email ?? '',
    name:
      metadata.name ??
      metadata.full_name ??
      supabaseUser.email?.split('@')[0] ??
      'User',
    full_name: metadata.full_name ?? metadata.name ?? '',
    company: metadata.company ?? '',
    website: metadata.website ?? '',
    phone: metadata.phone ?? '',
    bio: metadata.bio ?? '',
    createdAt: supabaseUser.created_at,
    created_at: supabaseUser.created_at,
  };
}

export function AuthProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [user, setUser] =
    useState<LocalUser | null>(null);

  const [session, setSession] =
    useState<Session | null>(null);

  const [loading, setLoading] =
    useState(true);

  async function refreshProfile(): Promise<void> {
    const {
      data: { user: currentUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !currentUser) {
      setUser(null);
      return;
    }

    const refreshedUser = mapSupabaseUser(currentUser);

    setUser(refreshedUser);

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(refreshedUser)
    );
  }

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      const {
        data: { session: currentSession },
        error,
      } = await supabase.auth.getSession();

      if (!mounted) return;

      if (error) {
        setSession(null);
        setUser(null);
      } else {
        setSession(currentSession);
        setUser(
          currentSession?.user
            ? mapSupabaseUser(currentSession.user)
            : null
        );
      }

      setLoading(false);
    }

    void loadSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        if (!mounted) return;

        setSession(currentSession);
        setUser(
          currentSession?.user
            ? mapSupabaseUser(currentSession.user)
            : null
        );

        setLoading(false);
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  async function signUp(
    email: string,
    password: string
  ) {
    const normalizedEmail = normalizeEmail(email);

    if (
      !normalizedEmail ||
      !normalizedEmail.includes('@')
    ) {
      return {
        error: new Error(
          'Please enter a valid email address.'
        ),
      };
    }

    if (password.length < 6) {
      return {
        error: new Error(
          'Password must contain at least 6 characters.'
        ),
      };
    }

    const { data, error } =
      await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            name: normalizedEmail.split('@')[0],
          },
        },
      });

    if (error) {
      return { error };
    }

    if (data.session && data.user) {
      const newUser = mapSupabaseUser(data.user);

      setSession(data.session);
      setUser(newUser);

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(newUser)
      );
    }

    return {
      error: null,
    };
  }

  async function signIn(
    email: string,
    password: string
  ) {
    const normalizedEmail = normalizeEmail(email);

    if (!normalizedEmail) {
      return {
        error: new Error(
          'Please enter your email address.'
        ),
      };
    }

    if (!password) {
      return {
        error: new Error(
          'Please enter your password.'
        ),
      };
    }

    const { data, error } =
      await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

    if (error) {
      return { error };
    }

    if (!data.user || !data.session) {
      return {
        error: new Error(
          'Supabase login session was not created.'
        ),
      };
    }

    const loggedInUser = mapSupabaseUser(data.user);

    setSession(data.session);
    setUser(loggedInUser);

    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify(loggedInUser)
    );

    return {
      error: null,
    };
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      return { error };
    }

    setSession(null);
    setUser(null);

    localStorage.removeItem(SESSION_KEY);

    return {
      error: null,
    };
  }

  async function updateProfile(
    updates: Partial<
      Pick<LocalUser, 'name' | 'email'>
    >
  ) {
    if (!user) {
      return {
        error: new Error(
          'You must be signed in.'
        ),
      };
    }

    const updateData: {
      email?: string;
      data?: {
        name: string;
      };
    } = {};

    if (updates.email !== undefined) {
      const newEmail = normalizeEmail(updates.email);

      if (
        !newEmail ||
        !newEmail.includes('@')
      ) {
        return {
          error: new Error(
            'Please enter a valid email address.'
          ),
        };
      }

      updateData.email = newEmail;
    }

    if (updates.name !== undefined) {
      updateData.data = {
        name: updates.name.trim() || user.name,
      };
    }

    const { data, error } =
      await supabase.auth.updateUser(updateData);

    if (error) {
      return { error };
    }

    if (data.user) {
      const updatedUser = mapSupabaseUser(data.user);

      setUser(updatedUser);

      localStorage.setItem(
        SESSION_KEY,
        JSON.stringify(updatedUser)
      );
    }

    return {
      error: null,
    };
  }

  const value: AuthContextValue = {
    user,
    profile: user,
    session,
    loading,
    refreshProfile,
    signIn,
    signUp,
    signOut,
    updateProfile,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider'
    );
  }

  return context;
}
