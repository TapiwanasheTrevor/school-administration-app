'use client';

import React from "react"

import { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth } from './firebase';
import { getDoc, doc } from 'firebase/firestore';
import { db } from './firebase';

interface UserData {
  uid: string;
  email: string;
  displayName?: string;
  schoolId?: string;
  schoolName?: string;
  role?: 'super-admin' | 'school-admin' | 'parent' | 'student';
  schoolData?: {
    name: string;
    address: string;
    phoneNumber: string;
  };
  isActive?: boolean;
  isSystemAccount?: boolean;
}

interface AuthContextType {
  user: User | null;
  userData: UserData | null;
  loading: boolean;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  userData: null,
  loading: true,
  isAuthenticated: false,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Faster timeout - show login sooner if auth is slow
    const timeout = setTimeout(() => {
      if (loading) {
        console.log('Auth timeout - showing login form');
        setLoading(false);
      }
    }, 1500); // Reduced from 3000ms to 1500ms

    // Early return if Firebase is not configured
    if (!auth) {
      console.error('Firebase auth not initialized');
      setLoading(false);
      clearTimeout(timeout);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      clearTimeout(timeout);

      if (firebaseUser) {
        setUser(firebaseUser);

        // Fetch additional user data from Firestore with timeout
        const userDataTimeout = setTimeout(() => {
          // Fallback if Firestore is too slow
          setUserData({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
          });
          setLoading(false);
        }, 2000);

        try {
          const userRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userRef);
          clearTimeout(userDataTimeout);

          if (userDoc.exists()) {
            setUserData({
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
              ...userDoc.data(),
            } as UserData);
          } else {
            setUserData({
              uid: firebaseUser.uid,
              email: firebaseUser.email || '',
            });
          }
        } catch (error) {
          clearTimeout(userDataTimeout);
          console.error('Error fetching user data:', error);
          setUserData({
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
          });
        }
      } else {
        setUser(null);
        setUserData(null);
      }
      setLoading(false);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        userData,
        loading,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
