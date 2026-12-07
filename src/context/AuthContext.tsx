import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiClient, setAccessToken } from '../api/client.ts';

export interface UserInfo {
  id: string;
  email: string;
  name: string;
  role: 'owner' | 'admin';
  businessId: string | null;
  onboardingCompleted: boolean;
}

export interface BusinessInfo {
  _id: string;
  name: string;
  category: string;
  description: string;
  logoUrl?: string;
  location: string;
  contactNumber: string;
  email: string;
  website?: string;
  socialLinks?: {
    instagram?: string;
    facebook?: string;
    whatsapp?: string;
    linkedin?: string;
    x?: string;
    googleBusiness?: string;
  };
  targetAudience: string;
  businessSize: string;
  monthlyBudget: number;
  preferredLanguage: string;
  currency: string;
  operatingHours: string;
  maxDiscountPercent: number;
}

export interface SubscriptionInfo {
  planTier: 'free' | 'starter' | 'professional';
  monthlyAiLimit: number;
  aiGenerationsUsed: number;
  status: string;
  billingMode: string;
}

interface AuthContextValue {
  user: UserInfo | null;
  business: BusinessInfo | null;
  subscription: SubscriptionInfo | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<UserInfo>;
  register: (name: string, email: string, password: string) => Promise<UserInfo>;
  claimAdmin: (name: string, email: string, password: string) => Promise<UserInfo>;
  logout: () => Promise<void>;
  refreshBusiness: () => Promise<void>;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [business, setBusiness] = useState<BusinessInfo | null>(null);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshBusiness = useCallback(async () => {
    try {
      const res = await apiClient.get('/businesses/me');
      setBusiness(res.data?.data?.business || null);
      setSubscription(res.data?.data?.subscription || null);
    } catch {
      setBusiness(null);
      setSubscription(null);
    }
  }, []);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiClient.post('/auth/refresh');
      const token = res.data?.data?.accessToken;
      const usr = res.data?.data?.user as UserInfo;
      if (token && usr) {
        setAccessToken(token);
        setUser(usr);
        if (usr.businessId) {
          await refreshBusiness();
        } else {
          setBusiness(null);
          setSubscription(null);
        }
      }
    } catch {
      setAccessToken(null);
      setUser(null);
      setBusiness(null);
      setSubscription(null);
    } finally {
      setIsLoading(false);
    }
  }, [refreshBusiness]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const login = async (email: string, password: string): Promise<UserInfo> => {
    const res = await apiClient.post('/auth/login', { email, password });
    const token = res.data.data.accessToken;
    const usr = res.data.data.user as UserInfo;
    setAccessToken(token);
    setUser(usr);
    if (usr.businessId) {
      await refreshBusiness();
    } else {
      setBusiness(null);
      setSubscription(null);
    }
    return usr;
  };

  const register = async (name: string, email: string, password: string): Promise<UserInfo> => {
    const res = await apiClient.post('/auth/register', { name, email, password });
    const token = res.data.data.accessToken;
    const usr = res.data.data.user as UserInfo;
    setAccessToken(token);
    setUser(usr);
    setBusiness(null);
    setSubscription(null);
    return usr;
  };

  const claimAdmin = async (name: string, email: string, password: string): Promise<UserInfo> => {
    const res = await apiClient.post('/auth/admin/claim', { name, email, password });
    const token = res.data.data.accessToken;
    const usr = res.data.data.user as UserInfo;
    setAccessToken(token);
    setUser(usr);
    return usr;
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } finally {
      setAccessToken(null);
      setUser(null);
      setBusiness(null);
      setSubscription(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        subscription,
        isLoading,
        login,
        register,
        claimAdmin,
        logout,
        refreshBusiness,
        refreshSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
