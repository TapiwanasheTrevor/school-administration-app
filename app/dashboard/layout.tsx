'use client';

import React from "react"

import { usePathname } from 'next/navigation';
import { ProtectedRoute } from '@/components/protected-route';
import { AdminSidebar } from '@/components/admin-sidebar';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-background">
        <AdminSidebar currentPath={pathname} />
        <main className="md:ml-64 transition-all">
          {children}
        </main>
      </div>
    </ProtectedRoute>
  );
}
