'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Touchpad, Cake, Clock, Award } from 'lucide-react';
import { ProductCard } from '../../lib/api/types';
import { formatCurrency } from '../../lib/format';
import { LogoHorizontal } from '../ui/Logo';

interface KioskAttractModeProps {
  products: ProductCard[];
  locale: 'uz' | 'ru';
  onWakeUp: () => void;
}

export function KioskAttractMode({
  products,
  locale,
  onWakeUp,
}: KioskAttractModeProps) {
  const isRu = locale === 'ru';
  // Vitrina uchun faqat rasmli eng chiroyli va mashhur mahsulotlarni tanlaymiz
  const showcaseProducts = products
    .filter((p) => p.imageUrl)
    .slice(0, 8);

  const [currentIndex, setCurrentIndex] = useState(0);

  // Har 6 soniyada keyingi tortga avtomatik o'tish
  useEffect(() => {
    if (showcaseProducts.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % showcaseProducts.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [showcaseProducts.length]);

  const currentProduct = showcaseProducts[currentIndex] || products[0];

  return (
    <div
      onClick={onWakeUp}
      onTouchStart={onWakeUp}
      className="fixed inset-0 z-50 bg-[#0A130C] text-white flex flex-col justify-between overflow-hidden cursor-pointer select-none"
    >
      {/* Orqa fon: Katta xiralashtirilgan atmosfera rasmi */}
      <AnimatePresence mode="wait">
        {currentProduct?.imageUrl && (
          <motion.div
            key={`bg-${currentProduct.id}`}
            initial={{ opacity: 0, scale: 1.08 }}
            animate={{ opacity: 0.28, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2 }}
            className="absolute inset-0 z-0 pointer-events-none"
          >
            <Image
              src={currentProduct.imageUrl}
              alt=""
              fill
              className="object-cover blur-3xl"
              priority
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hashamatli zumrad va oltin gradient parda */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#0A130C] via-[#0E1B10]/80 to-[#0A130C]/90 z-0 pointer-events-none" />

      {/* Yuqori brending qatori (Rasmiy web-sayt logotipi bilan) */}
      <div className="relative z-10 px-8 lg:px-16 pt-8 lg:pt-12 flex items-center justify-between">
        <LogoHorizontal inverted className="h-12 sm:h-14 lg:h-20 w-auto" />

        <div className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-black/40 border border-[#D4AF37]/40 backdrop-blur-md">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-xs lg:text-sm font-bold text-[#F5E6B3]">
            {isRu ? 'Интерактивная витрина' : 'Jonli interaktiv vitrina'}
          </span>
        </div>
      </div>

      {/* Markaziy qism: Katta jozibali tort slayderi */}
      <div className="relative z-10 px-8 lg:px-20 max-w-7xl mx-auto w-full my-auto py-6">
        <AnimatePresence mode="wait">
          {currentProduct && (
            <motion.div
              key={currentProduct.id}
              initial={{ opacity: 0, y: 30, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -30, scale: 0.96 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
            >
              {/* Chap tomon: Katta nafis rasm */}
              <div className="lg:col-span-6 flex justify-center">
                <div className="relative w-80 h-80 sm:w-[420px] sm:h-[420px] lg:w-[480px] lg:h-[480px] rounded-3xl overflow-hidden border-2 border-[#D4AF37]/60 shadow-[0_20px_60px_rgba(212,175,55,0.25)] group">
                  {currentProduct.imageUrl ? (
                    <Image
                      src={currentProduct.imageUrl}
                      alt={currentProduct.name}
                      fill
                      className="object-cover"
                      priority
                    />
                  ) : (
                    <div className="w-full h-full bg-[#1A2E1F] flex items-center justify-center text-[#D4AF37]">
                      <Cake className="w-24 h-24" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent pointer-events-none" />

                  {/* Katta status yorlig'i */}
                  <div className="absolute top-4 left-4 flex gap-2">
                    {currentProduct.isPopular && (
                      <span className="px-3.5 py-1.5 rounded-full bg-[#D4AF37] text-[#1C261E] font-black text-xs uppercase tracking-wider shadow-lg flex items-center gap-1.5">
                        <Award className="w-4 h-4" />
                        {isRu ? 'Хит продаж' : 'Eng xaridorgir'}
                      </span>
                    )}
                    {currentProduct.isNew && (
                      <span className="px-3.5 py-1.5 rounded-full bg-emerald-600 text-white font-black text-xs uppercase tracking-wider shadow-lg">
                        {isRu ? 'Новинка' : 'Yangi'}
                      </span>
                    )}
                  </div>

                  {currentProduct.weightLabel && (
                    <div className="absolute bottom-4 right-4 px-3 py-1 rounded-xl bg-black/70 border border-white/20 text-white text-xs font-bold backdrop-blur-xs">
                      {currentProduct.weightLabel}
                    </div>
                  )}
                </div>
              </div>

              {/* O'ng tomon: Ma'lumotlar va narx */}
              <div className="lg:col-span-6 space-y-5 text-left">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/50 text-[#F5E6B3] text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-[#D4AF37]" />
                  <span>{isRu ? 'Премиум десерт' : 'Mualliflik shirinligi'}</span>
                </div>

                <h2 className="font-serif font-black text-3xl sm:text-5xl lg:text-6xl text-white tracking-tight leading-tight">
                  {currentProduct.name}
                </h2>

                <div className="flex items-center gap-4 pt-2">
                  <div className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#D4AF37] tracking-tight">
                    {formatCurrency(currentProduct.price, locale)}
                  </div>
                  {currentProduct.oldPrice && currentProduct.oldPrice > currentProduct.price && (
                    <div className="text-xl sm:text-2xl text-gray-400 line-through font-bold">
                      {formatCurrency(currentProduct.oldPrice, locale)}
                    </div>
                  )}
                </div>

                <p className="text-sm sm:text-base lg:text-lg text-[#C8D6CA] leading-relaxed max-w-xl">
                  {isRu
                    ? 'Приготовлено из 100% натуральных ингредиентов: бельгийского шоколада, свежих ягод и нежных сливок от лучших кондитеров Mo‘jiza 777.'
                    : '100% tabiiy mahsulotlar: haqiqiy Belgiya shokoladi, barra rezavorlar va nozik qaymoqdan tayyorlangan Mo‘jiza 777 shohona shirinligi.'}
                </p>

                <div className="flex items-center gap-6 pt-3 text-xs sm:text-sm text-[#A6B7AA]">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#D4AF37]" />
                    <span>{isRu ? 'Свежая выпечка каждый день' : 'Har kuni yangi pishiriladi'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Award className="w-4 h-4 text-[#D4AF37]" />
                    <span>{isRu ? 'Халяль гарантия' : 'Halol standartida'}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Pastki qism: Ekranga teginish taklifi (Pulsing Call To Action) */}
      <div className="relative z-10 pb-8 lg:pb-12 text-center">
        <motion.div
          animate={{ scale: [1, 1.05, 1], y: [0, -4, 0] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          className="inline-flex items-center gap-3 px-8 lg:px-12 py-4 lg:py-5 rounded-full bg-gradient-to-r from-[#D4AF37] via-[#E5C358] to-[#D4AF37] text-[#1C261E] font-black text-base lg:text-xl shadow-[0_10px_35px_rgba(212,175,55,0.45)]"
        >
          <Touchpad className="w-6 h-6 lg:w-7 lg:h-7 animate-bounce text-[#1C261E]" />
          <span>
            {isRu
              ? '👆 Коснитесь экрана, чтобы открыть каталог'
              : '👆 Ekranga teging va katalogimiz bilan tanishing'}
          </span>
        </motion.div>
      </div>
    </div>
  );
}

export default KioskAttractMode;
