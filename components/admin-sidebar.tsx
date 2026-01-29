'use client';

import React from "react"

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  Users,
  DollarSign,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  BookOpen,
  Ticket,
  Shield,
  GraduationCap,
  Calendar,
  Receipt,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  requiredRole?: 'super-admin' | 'school-admin';
}

const navItems: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard className="h-5 w-5" />,
  },
  {
    label: 'Students',
    href: '/dashboard/students',
    icon: <Users className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Classes',
    href: '/dashboard/classes',
    icon: <GraduationCap className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Payments',
    href: '/dashboard/payments',
    icon: <DollarSign className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Fee Types',
    href: '/dashboard/fee-types',
    icon: <BookOpen className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Terms',
    href: '/dashboard/terms',
    icon: <Calendar className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Billing',
    href: '/dashboard/billing',
    icon: <Receipt className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Trip Fees',
    href: '/dashboard/trip-fees',
    icon: <Ticket className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Finance Reports',
    href: '/dashboard/finance',
    icon: <BarChart3 className="h-5 w-5" />,
    requiredRole: 'school-admin',
  },
  {
    label: 'Developer',
    href: '/dashboard/developer',
    icon: <Shield className="h-5 w-5" />,
    requiredRole: 'super-admin',
  },
  {
    label: 'Settings',
    href: '/dashboard/settings',
    icon: <Settings className="h-5 w-5" />,
  },
];

interface AdminSidebarProps {
  currentPath: string;
}

export function AdminSidebar({ currentPath }: AdminSidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { userData } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  // Filter nav items based on user role
  const filteredNavItems = navItems.filter((item) => {
    if (item.requiredRole) {
      return userData?.role === item.requiredRole;
    }
    return true;
  });

  return (
    <>
      {/* Mobile Toggle */}
      <div className="md:hidden fixed top-4 left-4 z-50">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setIsOpen(!isOpen)}
          className="bg-card border-border"
        >
          {isOpen ? (
            <X className="h-5 w-5" />
          ) : (
            <Menu className="h-5 w-5" />
          )}
        </Button>
      </div>

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen w-64 bg-sidebar border-r border-sidebar-border z-40 transition-transform md:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        )}
      >
        {/* Logo/Brand */}
        <div className="h-20 flex items-center justify-center border-b border-sidebar-border bg-gradient-to-r from-sidebar-primary to-primary">
          <Link href="/dashboard" className="flex items-center gap-2 text-sidebar-foreground font-bold text-xl">
            <div className="w-10 h-10 bg-sidebar-foreground/20 rounded-lg flex items-center justify-center">
              <span className="text-lg font-bold">SA</span>
            </div>
            <span className="hidden sm:inline">School Admin</span>
          </Link>
        </div>

        {/* User Info */}
        {userData && (
          <div className="p-4 border-b border-sidebar-border bg-sidebar-accent/30">
            <p className="text-xs text-sidebar-foreground/60 mb-1">Logged in as</p>
            <p className="text-sm font-semibold text-sidebar-foreground truncate">
              {userData.displayName || userData.email}
            </p>
            <p className="text-xs text-sidebar-foreground/60 capitalize">
              {userData.role?.replace('-', ' ')}
            </p>
          </div>
        )}

        {/* Navigation */}
        <nav className="p-4 space-y-2 flex-1 overflow-y-auto">
          {filteredNavItems.map((item) => (
            <Link key={item.href} href={item.href}>
              <Button
                variant={currentPath === item.href ? 'default' : 'ghost'}
                className={cn(
                  'w-full justify-start gap-3 mb-2 text-sm',
                  currentPath === item.href
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90'
                    : 'text-sidebar-foreground hover:bg-sidebar-accent/50'
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </Button>
            </Link>
          ))}
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-sidebar-border">
          <Button
            onClick={handleLogout}
            variant="ghost"
            className="w-full justify-start gap-3 text-sidebar-foreground hover:bg-sidebar-accent/50 text-sm"
          >
            <LogOut className="h-5 w-5" />
            <span>Logout</span>
          </Button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
