'use client';

import React from "react"
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { 
  signInWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  setPersistence, 
  browserLocalPersistence 
} from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertCircle, CheckCircle2, Shield, Eye, EyeOff } from 'lucide-react';
import { checkSystemSeeded, seedSystemData } from '@/lib/seed'; // Import checkSystemSeeded and seedSystemData

// Security constants
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_ATTEMPTS_PER_WINDOW = 3;

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [lockoutRemaining, setLockoutRemaining] = useState(0);
  const router = useRouter();
  
  // Google Auth Provider
  const googleProvider = new GoogleAuthProvider();
  
  // Rate limiting state
  const attemptTimestamps = useRef<number[]>([]);
  const localAttempts = useRef(0);

  // Background seed - non-blocking, runs once
  useEffect(() => {
    const seedInBackground = async () => {
      try {
        const isSeeded = await checkSystemSeeded();
        if (!isSeeded) {
          // Seed in background without blocking UI
          await seedSystemData();
        }
      } catch {
        // Silent fail - seeding will retry on next load
      }
    };
    
    seedInBackground();
  }, []);

  // Lockout countdown timer
  useEffect(() => {
    if (lockoutRemaining > 0) {
      const timer = setInterval(() => {
        setLockoutRemaining(prev => {
          if (prev <= 1000) {
            setIsLocked(false);
            return 0;
          }
          return prev - 1000;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [lockoutRemaining]);

  // Client-side rate limiting check
  const isRateLimited = (): boolean => {
    const now = Date.now();
    // Remove old timestamps outside the window
    attemptTimestamps.current = attemptTimestamps.current.filter(
      ts => now - ts < RATE_LIMIT_WINDOW_MS
    );
    return attemptTimestamps.current.length >= MAX_ATTEMPTS_PER_WINDOW;
  };

  const recordAttempt = () => {
    attemptTimestamps.current.push(Date.now());
    localAttempts.current += 1;
  };

  // Sanitize input to prevent injection
  const sanitizeInput = (input: string): string => {
    return input.trim().slice(0, 255);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Check if locked out
    if (isLocked) {
      const minutes = Math.ceil(lockoutRemaining / 60000);
      setError(`Too many failed attempts. Please try again in ${minutes} minute(s).`);
      return;
    }

    // Check rate limiting
    if (isRateLimited()) {
      setError('Too many login attempts. Please wait a moment before trying again.');
      return;
    }

    // Basic input validation
    const sanitizedEmail = sanitizeInput(email);
    const sanitizedPassword = password; // Don't trim passwords

    if (!sanitizedEmail || !sanitizedPassword) {
      setError('Please enter both email and password.');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (sanitizedPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    recordAttempt();

    try {
      await setPersistence(auth, browserLocalPersistence);
      const userCredential = await signInWithEmailAndPassword(auth, sanitizedEmail, sanitizedPassword);
      
      // Verify user document exists and is active
      const userDocRef = doc(db, 'users', userCredential.user.uid);
      const userDoc = await getDoc(userDocRef);
      
      if (!userDoc.exists()) {
        await auth.signOut();
        setError('Account not properly configured. Please contact administrator.');
        return;
      }

      const userData = userDoc.data();
      
      // Check if account is locked
      if (userData.lockedUntil && new Date(userData.lockedUntil) > new Date()) {
        await auth.signOut();
        const lockTime = new Date(userData.lockedUntil);
        setError(`Account temporarily locked until ${lockTime.toLocaleTimeString()}.`);
        return;
      }

      // Check if account is active
      if (userData.isActive === false) {
        await auth.signOut();
        setError('This account has been deactivated. Please contact administrator.');
        return;
      }

      // Reset failed attempts and update last login
      await updateDoc(userDocRef, {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLogin: new Date().toISOString(),
      });

      // Reset local attempts
      localAttempts.current = 0;
      attemptTimestamps.current = [];
      
      router.push('/dashboard');
    } catch (err: any) {
      // Handle failed login - update attempts in database if possible
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        // Increment local attempt counter for lockout
        if (localAttempts.current >= MAX_LOGIN_ATTEMPTS) {
          setIsLocked(true);
          setLockoutRemaining(LOCKOUT_DURATION_MS);
          setError('Too many failed attempts. Account temporarily locked for 15 minutes.');
        } else {
          const remaining = MAX_LOGIN_ATTEMPTS - localAttempts.current;
          setError(`Invalid email or password. ${remaining} attempt(s) remaining.`);
        }
      } else if (err.code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (err.code === 'auth/user-disabled') {
        setError('This account has been disabled. Please contact support.');
      } else if (err.code === 'auth/too-many-requests') {
        setIsLocked(true);
        setLockoutRemaining(LOCKOUT_DURATION_MS);
        setError('Too many failed attempts. Please try again later.');
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Email/Password sign-in is not enabled. Please enable it in Firebase Console: Authentication > Sign-in method > Email/Password.');
      } else {
        setError('An error occurred. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Handle Google Sign-In - only allows registered users
  const handleGoogleLogin = async () => {
    setError(null);
    setSuccess(null);
    setGoogleLoading(true);

    try {
      await setPersistence(auth, browserLocalPersistence);
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;

      // Check if user is registered in Firestore
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (!userDoc.exists()) {
        // User is not registered - sign them out and show error
        await auth.signOut();
        setError('You are not registered in the system. Please contact your administrator to create an account for you.');
        return;
      }

      const userData = userDoc.data();

      // Check if account is active
      if (userData.isActive === false) {
        await auth.signOut();
        setError('This account has been deactivated. Please contact administrator.');
        return;
      }

      // Check if account is locked
      if (userData.lockedUntil && new Date(userData.lockedUntil) > new Date()) {
        await auth.signOut();
        const lockTime = new Date(userData.lockedUntil);
        setError(`Account temporarily locked until ${lockTime.toLocaleTimeString()}.`);
        return;
      }

      // Update last login
      await updateDoc(userDocRef, {
        lastLogin: new Date().toISOString(),
        lastLoginMethod: 'google',
      });

      router.push('/dashboard');
    } catch (err: any) {
      if (err.code === 'auth/popup-closed-by-user') {
        // User closed popup, don't show error
        return;
      } else if (err.code === 'auth/operation-not-allowed') {
        setError('Google sign-in is not enabled. Please enable it in Firebase Console: Authentication > Sign-in method > Google.');
      } else if (err.code === 'auth/cancelled-popup-request') {
        // Multiple popups, ignore
        return;
      } else {
        setError('Failed to sign in with Google. Please try again.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <div className="p-8">
          {/* Header */}
          <div className="mb-8 text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 bg-gradient-to-br from-primary to-secondary rounded-lg flex items-center justify-center">
                <span className="text-white text-3xl font-bold">SA</span>
              </div>
            </div>
            <h1 className="text-3xl font-bold text-foreground mb-2">School Admin</h1>
            <p className="text-muted-foreground">Student Management System</p>
          </div>

          {/* Success Alert */}
          {success && (
            <Alert className="mb-6 border-green-500 bg-green-50 text-green-800">
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">{success}</AlertDescription>
            </Alert>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-medium">
                Email Address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="admin@school.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || googleLoading}
                required
                className="bg-input border-border"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || googleLoading}
                  required
                  className="bg-input border-border pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              disabled={loading || googleLoading}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-10 mt-6"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          {/* Google Sign-In Button */}
          <Button
            type="button"
            variant="outline"
            onClick={handleGoogleLogin}
            disabled={loading || googleLoading}
            className="w-full bg-transparent"
          >
            {googleLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Sign in with Google
              </>
            )}
          </Button>

          {/* Security Footer */}
          <div className="mt-6 pt-6 border-t border-border">
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Shield className="h-4 w-4" />
              <span>Secure login with encryption</span>
            </div>
            <p className="text-xs text-muted-foreground text-center mt-2">
              For authorized school administrators only
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
