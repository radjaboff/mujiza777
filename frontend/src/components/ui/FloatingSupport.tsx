'use client';

import React, { useState } from 'react';
import { Send, Sparkles } from 'lucide-react';
import { FloatingAiModal } from '../ai/FloatingAiModal';

interface FloatingSupportProps {
  locale: 'uz' | 'ru';
  telegramUrl?: string;
  phone?: string;
}

export const FloatingSupport: React.FC<FloatingSupportProps> = ({
  locale,
  telegramUrl = 'https://t.me/mujizashirinliklari777',
}) => {
  const isRu = locale === 'ru';
  const [isAiOpen, setIsAiOpen] = useState(false);

  return (
    <>
      <aside
        aria-label="Aloqa va AI Yordamchi"
        className="fixed bottom-20 sm:bottom-6 right-3 sm:right-6 z-40 pointer-events-auto flex items-center gap-2"
      >
        {/* Mo'jiza AI Suzuvchi Tugmasi: Mobilda ixcham dumaloq (44px), kompyuterda keng */}
        <button
          type="button"
          onClick={() => setIsAiOpen((prev) => !prev)}
          className="group flex items-center justify-center w-11 h-11 sm:w-auto sm:h-12 sm:px-4 rounded-full bg-gradient-to-r from-[#244B2B] via-[#1E3D24] to-[#122416] text-white shadow-xl hover:shadow-2xl border border-[#D4AF37] transition-all duration-300 hover:scale-105 active:scale-95 cursor-pointer relative flex-shrink-0"
          aria-label={isRu ? 'Открыть AI-консультанта' : 'Mo‘jiza AI yordamchini ochish'}
          title={isRu ? 'Mo‘jiza AI · Консультант по тортам' : 'Mo‘jiza AI · Qandolat maslahatchisi'}
        >
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#D4AF37] text-[#1C261E] flex items-center justify-center flex-shrink-0 shadow-xs group-hover:rotate-12 transition-transform">
            <Sparkles className="w-3.5 h-3.5 text-[#1C261E]" />
          </div>
          
          {/* Kompyuterda chiroyli yozuv */}
          <span className="text-xs font-bold tracking-wide pl-2 pr-1 text-[#F5F2EA] hidden sm:flex items-center gap-1.5">
            <span>Mo‘jiza AI</span>
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
          </span>

          {/* Mobilda burchakdagi miltillovchi yashil onlayn nuqta */}
          <span className="sm:hidden absolute -top-0.5 -right-0.5 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-[#1E3D24]" />
          </span>
        </button>

        {/* Telegram Tugmasi: Mobilda ekran toza turishi uchun yashiriladi, faqat kompyuterda chiqadi */}
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden sm:flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-r from-[#244B2B] to-[#1E3D24] text-white shadow-xl hover:shadow-2xl border border-[#D4AF37]/50 transition-all duration-300 hover:scale-105 active:scale-95 flex-shrink-0"
          aria-label="Telegram orqali yozish"
          title={isRu ? 'Написать в Telegram' : 'Telegram orqali yozish'}
        >
          <div className="w-7 h-7 rounded-full bg-[#D4AF37] text-[#1C261E] flex items-center justify-center flex-shrink-0 shadow-xs group-hover:rotate-12 transition-transform">
            <Send className="w-3.5 h-3.5" />
          </div>
        </a>
      </aside>

      {/* Ochiluvchi AI Chat Modali */}
      <FloatingAiModal
        locale={locale}
        isOpen={isAiOpen}
        onClose={() => setIsAiOpen(false)}
      />
    </>
  );
};

export default FloatingSupport;
