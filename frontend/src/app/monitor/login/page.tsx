'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, User, AlertCircle, Loader2, ArrowRight, Tv, ShieldCheck } from 'lucide-react';
import { LogoEmblem } from '../../../components/ui/Logo';
import { apiClient } from '../../../lib/api/client';
import type { AdminUser } from '../../../lib/api/types';

export default function MonitorLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const profile = await apiClient<AdminUser>('/api/admin/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });

      if (profile?.role !== 'MONITOR' && profile?.role !== 'ADMIN') {
        await apiClient('/api/admin/auth/logout', { method: 'POST' }).catch(() => {});
        setIsLoading(false);
        setErrorMessage('Bu hisob do‘kon monitori uchun emas. Monitor loginidan kiring.');
        return;
      }

      router.push('/monitor');
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err?.message || 'Login yoki parol noto‘g‘ri kiritildi.');
    }
  };

  return (
    <div className="min-h-screen bg-[#121D15] text-white flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="w-16 h-16 mx-auto mb-4">
          <LogoEmblem size={64} />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight flex items-center justify-center gap-2">
          <Tv className="w-7 h-7 text-[#D4AF37]" />
          <span>Mo‘jiza 777 · Monitor</span>
        </h1>
        <p className="mt-2 text-xs sm:text-sm text-[#A6B7AA]">
          Do‘kon vitrina ekranini ishga tushirish uchun maxsus kirish
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-[#1A281E] py-8 px-6 sm:px-10 shadow-2xl rounded-3xl border border-[#28392B]">
          {errorMessage && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-700/50 text-red-200 text-xs flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#F5F2EA] mb-1.5">
                Monitor logini (kodi)
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-[#8C9B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="monitormujiza777"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#28392B] text-sm text-white focus:outline-none focus:border-[#D4AF37] bg-[#121D15]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#F5F2EA] mb-1.5">
                Maxfiy parol
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C9B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#28392B] text-sm text-white focus:outline-none focus:border-[#D4AF37] bg-[#121D15]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#D4AF37] text-[#1C261E] hover:bg-[#C69F24] font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Tekshirilmoqda...</span>
                </>
              ) : (
                <>
                  <span>Monitorni ochish</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#28392B] flex items-center justify-center text-xs text-[#D4AF37] font-bold gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Faqat ruxsat etilgan do‘kon ekrani</span>
          </div>
        </div>
      </div>
    </div>
  );
}
