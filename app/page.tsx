'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { LoginForm } from '@/components/login-form';
import { Loader2 } from 'lucide-react';

export default function Home() {
  const { isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [showLogin, setShowLogin] = useState(false);

  // Show login form after a brief moment even if still loading
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowLogin(true);
    }, 800); // Reduced from 1500ms to 800ms for faster display
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loading && isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, loading, router]);

  // Show login form if: not loading, or timeout reached, and not authenticated
  if (!loading || showLogin) {
    if (isAuthenticated) {
      return (
        <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#eff6ff' }}>
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" style={{ color: '#4f46e5' }} />
            <p style={{ color: '#6b7280' }}>Redirecting to dashboard...</p>
          </div>
        </div>
      );
    }
    return <LoginForm />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: '#eff6ff' }}>
      <div className="text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" style={{ color: '#4f46e5' }} />
        <p style={{ color: '#6b7280' }}>Loading...</p>
      </div>
    </div>
  );
}
