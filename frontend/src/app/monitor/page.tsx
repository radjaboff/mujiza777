'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KioskView } from '../../components/kiosk/KioskView';
import { apiClient } from '../../lib/api/client';
import type { AdminUser } from '../../lib/api/types';

export default function MonitorPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient<AdminUser>('/api/admin/auth/me')
      .then((profile) => {
        if (!active) return;
        if (!profile || (profile.role !== 'MONITOR' && profile.role !== 'ADMIN')) {
          router.replace('/monitor/login');
          return;
        }
        setAuthorized(true);
      })
      .catch(() => {
        if (active) router.replace('/monitor/login');
      });
    return () => {
      active = false;
    };
  }, [router]);

  const handleLogout = async () => {
    try {
      await apiClient('/api/admin/auth/logout', { method: 'POST' });
    } catch {}
    router.replace('/monitor/login');
  };

  if (!authorized) {
    return (
      <main className="min-h-screen bg-[#0A130C] grid place-items-center text-sm font-semibold text-[#D4AF37]">
        Monitor sessiyasi tekshirilmoqda…
      </main>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0A130C]" />}>
      <KioskView initialLocale="uz" onLogout={handleLogout} />
    </Suspense>
  );
}
