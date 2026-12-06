'use client';

import React, { useState, useEffect } from 'react';

interface KioskBoutiqueClockProps {
  locale: 'uz' | 'ru';
}

const UZ_DAYS = ['Yakshanba', 'Dushanba', 'Seshanba', 'Chorshanba', 'Payshanba', 'Juma', 'Shanba'];
const UZ_MONTHS = [
  'Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun',
  'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr',
];

const RU_DAYS = ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'];
const RU_MONTHS = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

/**
 * Shveytsariya boutique uslubidagi jonli analog + raqamli soat, hafta kuni, sana va Qarshi kapsulasi.
 */
export const KioskBoutiqueClock: React.FC<KioskBoutiqueClockProps> = ({ locale }) => {
  const isRu = locale === 'ru';
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hours = now ? now.getHours() : 12;
  const minutes = now ? now.getMinutes() : 0;
  const seconds = now ? now.getSeconds() : 0;

  const hh = String(hours).padStart(2, '0');
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  // Analog strelka burchaklari
  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = ((hours % 12) + minutes / 60) * 30;

  const weekdayLabel = now
    ? isRu
      ? RU_DAYS[now.getDay()]
      : UZ_DAYS[now.getDay()]
    : '';

  const dateLabel = now
    ? isRu
      ? `${now.getDate()} ${RU_MONTHS[now.getMonth()]}, ${now.getFullYear()}`
      : `${now.getDate()}-${UZ_MONTHS[now.getMonth()]}, ${now.getFullYear()}`
    : '';

  return (
    <div className="hidden xl:flex items-center gap-3.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-[#FBF9F4] via-white to-[#FBF9F4] dark:from-[#162419] dark:via-[#1C2D20] dark:to-[#162419] border border-[#D4AF37]/45 shadow-[0_4px_20px_-6px_rgba(212,175,55,0.28)] select-none">
      
      {/* 1. Jonli Oltin Analog Soat Siferblati */}
      <div className="relative w-10 h-10 flex-shrink-0 flex items-center justify-center">
        <svg viewBox="0 0 64 64" className="w-full h-full drop-shadow-xs">
          <defs>
            <linearGradient id="watchGoldRing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5E6B3" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9C7514" />
            </linearGradient>
          </defs>

          {/* Tashqi tilla hoshiya va ichki fon */}
          <circle
            cx="32"
            cy="32"
            r="29"
            fill="currentColor"
            className="text-[#244B2B] dark:text-[#0E1810]"
            stroke="url(#watchGoldRing)"
            strokeWidth="2.5"
          />
          <circle
            cx="32"
            cy="32"
            r="24.5"
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.28"
            strokeWidth="0.75"
          />

          {/* 12 ta soat belgisi */}
          {Array.from({ length: 12 }).map((_, i) => {
            const isCardinal = i % 3 === 0;
            return (
              <line
                key={i}
                x1="32"
                y1={isCardinal ? '6.5' : '7.5'}
                x2="32"
                y2={isCardinal ? '11.5' : '10'}
                stroke="#D4AF37"
                strokeWidth={isCardinal ? '1.8' : '1'}
                strokeLinecap="round"
                transform={`rotate(${i * 30} 32 32)`}
                opacity={isCardinal ? 1 : 0.65}
              />
            );
          })}

          {/* Soat strelkasi */}
          <line
            x1="32"
            y1="32"
            x2="32"
            y2="18"
            stroke="#FFFFFF"
            strokeWidth="2.6"
            strokeLinecap="round"
            transform={`rotate(${hourDeg} 32 32)`}
          />

          {/* Daqiqa strelkasi */}
          <line
            x1="32"
            y1="32"
            x2="32"
            y2="13"
            stroke="#F5E6B3"
            strokeWidth="1.9"
            strokeLinecap="round"
            transform={`rotate(${minDeg} 32 32)`}
          />

          {/* Jonli Sekund strelkasi */}
          <line
            x1="32"
            y1="36"
            x2="32"
            y2="10.5"
            stroke="#D4AF37"
            strokeWidth="1.15"
            strokeLinecap="round"
            transform={`rotate(${secDeg} 32 32)`}
          />

          {/* Markaziy qizil/oltin nuqta */}
          <circle cx="32" cy="32" r="2.4" fill="#D4AF37" />
          <circle cx="32" cy="32" r="1" fill="#1C261E" />
        </svg>
      </div>

      {/* 2. Nafis Raqamli Vaqt */}
      <div className="flex items-baseline gap-0.5 tabular-nums">
        <span className="font-serif font-black text-2xl text-[#1C261E] dark:text-white tracking-tight">
          {hh}
        </span>
        <span
          className={`font-serif font-black text-xl text-[#D4AF37] transition-opacity duration-300 ${
            seconds % 2 === 0 ? 'opacity-100' : 'opacity-35'
          }`}
        >
          :
        </span>
        <span className="font-serif font-black text-2xl text-[#1C261E] dark:text-white tracking-tight">
          {mm}
        </span>
        <span className="ml-1.5 text-[11px] font-mono font-bold text-[#9C7514] dark:text-[#D4AF37] bg-[#D4AF37]/15 dark:bg-[#D4AF37]/20 px-1.5 py-0.5 rounded-md border border-[#D4AF37]/30 self-center">
          {ss}
        </span>
      </div>

      {/* Vertikal oltin ajratgich */}
      <div className="h-7 w-px bg-gradient-to-b from-transparent via-[#D4AF37]/50 to-transparent" />

      {/* 3. Hafta kuni, Sana va Qarshi */}
      {dateLabel && (
        <div className="flex flex-col justify-center leading-tight">
          <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#244B2B] dark:text-[#E5C358] whitespace-nowrap">
            <span>{weekdayLabel}</span>
            <span className="text-[#D4AF37] text-[10px]">✦</span>
            <span>{isRu ? 'г. Карши' : 'Qarshi'}</span>
          </div>
          <span className="text-[10.5px] font-semibold text-[#596B5E] dark:text-[#A6B7AA] mt-0.5 whitespace-nowrap">
            {dateLabel}
          </span>
        </div>
      )}

    </div>
  );
};

export default KioskBoutiqueClock;
