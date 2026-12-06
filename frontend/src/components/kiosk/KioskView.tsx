'use client';

import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Search, 
  RefreshCw, 
  Maximize, 
  Minimize, 
  Cake, 
  Clock, 
  Eye, 
  Phone,
  Flame, 
  X,
  ArrowUpDown,
  Sun,
  Moon,
  Globe,
  ChevronRight,
  ChevronUp,
  Play,
  LogOut
} from 'lucide-react';
import { ProductCard, Category, ProductDetail } from '../../lib/api/types';
import { formatCurrency, formatPrepTime } from '../../lib/format';
import { ALL_DEMO_PRODUCTS } from '../../lib/products-data';
import { KioskAttractMode } from './KioskAttractMode';
import { KioskProductModal } from './KioskProductModal';
import { KioskBoutiqueClock } from './KioskBoutiqueClock';
import { LogoHorizontal } from '../ui/Logo';
import { BakeryAtmosphere } from '../ui/BakeryAtmosphere';
import { WaxSealBadge } from '../ui/WaxSealBadge';
import { useTheme } from '../../lib/theme/useTheme';

interface KioskViewProps {
  initialLocale?: 'uz' | 'ru';
  onLogout?: () => void;
}

const CATEGORY_ICONS: Record<string, string> = {
  tortlar: '🎂',
  'mini-tortlar': '🧁',
  ruletlar: '🍥',
  pirojniylar: '🍰',
  pishiriqlar: '🥐',
  shirinliklar: '🍪',
  ichimliklar: '☕',
};

const CATEGORY_DEFAULT_IMAGES: Record<string, string> = {
  tortlar: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=150&auto=format&fit=crop&q=80',
  'mini-tortlar': 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=150&auto=format&fit=crop&q=80',
  ruletlar: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=150&auto=format&fit=crop&q=80',
  pirojniylar: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=150&auto=format&fit=crop&q=80',
  pishiriqlar: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=150&auto=format&fit=crop&q=80',
  shirinliklar: 'https://images.unsplash.com/photo-1569864321398-34823a9d9e4a?w=150&auto=format&fit=crop&q=80',
  ichimliklar: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=150&auto=format&fit=crop&q=80',
};

const DEFAULT_CATEGORIES: Category[] = [
  { 
    id: 1, 
    name: 'Yumaloq tortlar', 
    nameRu: 'Круглые торты', 
    slug: 'tortlar', 
    imageUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 2, 
    name: 'Mini-tortlar (Bento)', 
    nameRu: 'Мини-торты (Бенто)', 
    slug: 'mini-tortlar', 
    imageUrl: 'https://images.unsplash.com/photo-1588195538326-c5b1e9f80a1b?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 3, 
    name: 'Ruletlar va desertlar', 
    nameRu: 'Рулеты и десерты', 
    slug: 'ruletlar', 
    imageUrl: 'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 4, 
    name: 'Pirojniylar & Eklerlar', 
    nameRu: 'Пирожные и эклеры', 
    slug: 'pirojniylar', 
    imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 5, 
    name: 'Pishiriqlar & Kruassanlar', 
    nameRu: 'Выпечка и круассаны', 
    slug: 'pishiriqlar', 
    imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 6, 
    name: 'Fransuz makaronlari', 
    nameRu: 'Французские макаронс', 
    slug: 'shirinliklar', 
    imageUrl: 'https://images.unsplash.com/photo-1569864321398-34823a9d9e4a?w=150&auto=format&fit=crop&q=80' 
  },
  { 
    id: 7, 
    name: 'Qahva va choylar', 
    nameRu: 'Кофе и авторский чай', 
    slug: 'ichimliklar', 
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=150&auto=format&fit=crop&q=80' 
  },
];

export function KioskView({ initialLocale = 'uz', onLogout }: KioskViewProps) {
  const searchParams = useSearchParams();
  const langParam = searchParams?.get('lang');
  const [locale, setLocale] = useState<'uz' | 'ru'>((langParam === 'ru' ? 'ru' : initialLocale) || 'uz');
  const isRu = locale === 'ru';
  const { isDark, toggleTheme } = useTheme();

  // Asosiy ma'lumotlar
  const [products, setProducts] = useState<ProductCard[]>(ALL_DEMO_PRODUCTS);
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES);
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>('tortlar');

  // Filtrlash va qidiruv
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subFilter, setSubFilter] = useState<'all' | 'discounted' | 'new' | 'popular'>('all');
  const [sortOption, setSortOption] = useState<string>('');

  // Rasmlar xatoliklarini boshqarish (buzuq rasmlar chiqmasligi uchun)
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const markImageFailed = useCallback((url?: string | null) => {
    if (!url) return;
    setFailedImages((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  }, []);

  // Holatlar
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductCard | ProductDetail | null>(null);
  const [isAttractMode, setIsAttractMode] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showScrollTop, setShowScrollTop] = useState<boolean>(false);

  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const mobileCapsuleRef = useRef<HTMLDivElement>(null);

  // Pastga tushganda "Tepaga qaytish" tugmasini ko'rsatish
  useEffect(() => {
    const onScroll = () => {
      setShowScrollTop(window.scrollY > 320);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Backenddan ma'lumotlarni yuklash (Offline bo'lsa demo bazani saqlaydi)
  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch(`/api/public/products?lang=${locale}`, { cache: 'no-store' }),
        fetch(`/api/public/categories?lang=${locale}`, { cache: 'no-store' }),
      ]);

      if (catRes.ok) {
        const catData: Category[] = await catRes.json();
        if (catData && catData.length > 0) {
          setCategories(catData.filter((c) => c.isActive !== false));
        }
      }

      if (prodRes.ok) {
        const prodJson = await prodRes.json();
        const list: ProductCard[] = Array.isArray(prodJson) ? prodJson : (prodJson?.content || []);
        if (list.length > 0) {
          setProducts(list);
        }
      }
    } catch {
      // Backend offline bo'lsa ham ALL_DEMO_PRODUCTS tufayli vitrina to'la bo'lib turaveradi
    } finally {
      setIsRefreshing(false);
    }
  }, [locale]);

  // Boshlang'ich yuklash va har 60 soniyada fon yangilanishi
  useEffect(() => {
    fetchData();
    const pollInterval = setInterval(() => {
      fetchData();
    }, 60000);
    return () => clearInterval(pollInterval);
  }, [fetchData]);

  // Harakatsizlik taymeri (Attract mode: 90 soniya)
  const resetIdleTimer = useCallback(() => {
    if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
    idleTimeoutRef.current = setTimeout(() => {
      if (!selectedProduct) {
        setIsAttractMode(true);
      }
    }, 90000);
  }, [selectedProduct]);

  useEffect(() => {
    const handleActivity = () => resetIdleTimer();
    window.addEventListener('touchstart', handleActivity, { passive: true });
    window.addEventListener('pointerdown', handleActivity, { passive: true });
    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity, { passive: true });
    window.addEventListener('scroll', handleActivity, { passive: true });
    resetIdleTimer();

    return () => {
      if (idleTimeoutRef.current) clearTimeout(idleTimeoutRef.current);
      window.removeEventListener('touchstart', handleActivity);
      window.removeEventListener('pointerdown', handleActivity);
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
    };
  }, [resetIdleTimer]);

  // Fullscreen holatini kuzatish
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  // Tanlangan faol toifa obyekti
  const activeCategory = useMemo(() => {
    return categories.find((c) => c.slug === selectedCategorySlug) || categories[0];
  }, [categories, selectedCategorySlug]);

  // Toifalar bo'yicha mahsulotlar soni
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    products.forEach((p) => {
      map[p.categorySlug] = (map[p.categorySlug] || 0) + 1;
    });
    return map;
  }, [products]);

  // Filtrlangan mahsulotlar ro'yxati
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        if (!searchQuery.trim() && selectedCategorySlug && p.categorySlug !== selectedCategorySlug) {
          return false;
        }
        if (subFilter === 'discounted' && (!p.oldPrice || p.oldPrice <= p.price)) return false;
        if (subFilter === 'new' && !p.isNew) return false;
        if (subFilter === 'popular' && !p.isPopular) return false;

        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (!p.name.toLowerCase().includes(q)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortOption === 'price_asc') return a.price - b.price;
        if (sortOption === 'price_desc') return b.price - a.price;
        return 0;
      });
  }, [products, selectedCategorySlug, subFilter, searchQuery, sortOption]);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategorySlug(slug);
    setSubFilter('all');
    if (window.scrollY > 120) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className="min-h-screen bg-[#FBF9F4] dark:bg-[#0F1712] text-[#1C261E] dark:text-[#F5F2EA] flex flex-col relative select-none touch-manipulation overflow-x-hidden transition-colors duration-300"
    >
      {/* Web-saytning o'zidagi jonli oltin yulduzchalar va chang atmosferasi */}
      <BakeryAtmosphere />

      {/* 1. WEB-SAYT BILAN 100% BIR XIL LOGOTIP VA TUNGI REJIMLI KIOSK NAVBAR */}
      <header className="sticky top-0 z-40 w-full bg-white/95 dark:bg-[#121D15]/95 backdrop-blur-md border-b border-[#E9E5DD] dark:border-[#28392B] shadow-sm transition-colors duration-300">
        <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14">
          <div className="flex items-center justify-between h-16 sm:h-20 lg:h-24 gap-3 sm:gap-5">
            
            {/* Chap: Aynan web-saytdagi rasmiy LogoHorizontal + Jonli vitrina indikatori */}
            <div className="flex items-center gap-3 sm:gap-4 flex-shrink-0">
              <div
                onClick={() => {
                  setSelectedCategorySlug(categories[0]?.slug || 'tortlar');
                  setSubFilter('all');
                  setSearchQuery('');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="cursor-pointer group hover:opacity-95 transition-opacity"
              >
                <LogoHorizontal className="h-12 sm:h-14 lg:h-[72px] w-auto" />
              </div>

              <div className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-700/40 text-emerald-800 dark:text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider shadow-2xs">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span>{isRu ? 'Витрина магазина' : 'Do‘kon vitrinasi'}</span>
              </div>
            </div>

            {/* O'rta: Shveytsariya Boutique Analog + Raqamli Soati */}
            <KioskBoutiqueClock locale={locale} />

            {/* O'ng: Telefon, Slayd-shou, Til, Tungi rejim, Yangilash va Fullscreen */}
            <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
              {/* Telefon va ish vaqti (web-sayt navbaridagi kabi) */}
              <div className="hidden lg:flex flex-col text-right leading-tight pr-2 whitespace-nowrap">
                <div className="flex items-center justify-end gap-1.5 font-extrabold text-sm xl:text-base text-[#1C261E] dark:text-[#F5F2EA]">
                  <Phone className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>+998 93 706 73 21</span>
                </div>
                <span className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA] mt-0.5">
                  {isRu ? 'Ежедневно 09:00 – 22:00' : 'Har kuni 09:00 – 22:00'}
                </span>
              </div>

              {/* Slayd-shou (Attract Mode) ni qo'lda yoqish tugmasi */}
              <button
                type="button"
                onClick={() => setIsAttractMode(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#D4AF37] hover:bg-[#C59B27] text-[#1C261E] text-xs font-extrabold shadow-xs hover:shadow transition-all active:scale-95 cursor-pointer whitespace-nowrap"
                title={isRu ? 'Запустить экранную заставку' : 'Reklama slayd-shousini yoqish'}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isRu ? 'Слайд-шоу' : 'Slayd-shou'}</span>
              </button>

              {/* Til almashtirish (Web-sayt Header uslubida Globe kapsula) */}
              <button
                type="button"
                onClick={() => setLocale(locale === 'uz' ? 'ru' : 'uz')}
                className="p-2 sm:px-3 sm:py-2 rounded-full border border-[#E9E5DD] dark:border-[#28392B] hover:border-[#D4AF37] text-xs font-bold text-[#1C261E] dark:text-[#F5F2EA] flex items-center gap-1.5 hover:bg-[#F4EFE6] dark:hover:bg-[#1A281E] transition-colors cursor-pointer active:scale-95"
                title={isRu ? 'Сменить язык' : 'Tilni almashtirish'}
              >
                <Globe className="w-4 h-4 text-[#244B2B] dark:text-[#D4AF37]" />
                <span className="uppercase text-[11px] font-extrabold">{locale}</span>
              </button>

              {/* TUNGI / KUNDUZGI REJIM TUGMASI (Web-sayt bilan 100% sinxron) */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 sm:p-2.5 rounded-full border border-[#E9E5DD] dark:border-[#28392B] hover:border-[#D4AF37] text-[#1C261E] dark:text-[#F5F2EA] hover:bg-[#F4EFE6] dark:hover:bg-[#1A281E] transition-all group cursor-pointer active:scale-90"
                title={isDark ? (isRu ? 'Светлый режим' : 'Kunduzgi rejim') : (isRu ? 'Тёмный режим' : 'Tungi rejim')}
                aria-label="Tungi rejim"
              >
                {isDark ? (
                  <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-[#E5C358] group-hover:rotate-45 transition-transform duration-300" />
                ) : (
                  <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-[#244B2B] group-hover:-rotate-12 transition-transform duration-300" />
                )}
              </button>

              {/* Yangilash tugmasi */}
              <button
                type="button"
                onClick={() => fetchData()}
                title={isRu ? 'Обновить меню' : 'Menyuni yangilash'}
                className="p-2 sm:p-2.5 rounded-full border border-[#E9E5DD] dark:border-[#28392B] hover:border-[#D4AF37] text-[#1C261E] dark:text-[#F5F2EA] hover:bg-[#F4EFE6] dark:hover:bg-[#1A281E] transition-all cursor-pointer active:scale-90"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-[#D4AF37]' : ''}`} />
              </button>

              {/* To'liq ekran tugmasi */}
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isRu ? 'На весь экран' : 'To‘liq ekran (F11)'}
                className="p-2 sm:p-2.5 rounded-full bg-[#244B2B] hover:bg-[#1A3720] text-white transition-all cursor-pointer active:scale-90 shadow-xs"
              >
                {isFullscreen ? <Minimize className="w-4 h-4 text-[#D4AF37]" /> : <Maximize className="w-4 h-4 text-[#D4AF37]" />}
              </button>

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  title={isRu ? 'Выйти из монитора' : 'Monitordan chiqish'}
                  className="p-2 sm:p-2.5 rounded-full border border-[#E9E5DD] dark:border-[#28392B] hover:border-red-400 text-[#596B5E] dark:text-[#A6B7AA] hover:text-red-500 transition-all cursor-pointer active:scale-90"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              )}
            </div>

          </div>
        </div>
      </header>

      {/* 2. ASOSIY KONTENT (Web-sayt katalogi bilan bir xil joylashuv va animatsiyalar) */}
      <div className="relative z-10 max-w-[1720px] w-full mx-auto px-4 sm:px-8 lg:px-12 xl:px-16 pt-4 pb-12 space-y-5">
        
        {/* Dekorativ Navigatsiya zanjiri (Breadcrumb) + Ko'rsatma lentasi */}
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#596B5E] dark:text-[#A6B7AA]"
        >
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[#1C261E] dark:text-[#F5F2EA]">Mo‘jiza 777</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>{isRu ? 'Каталог' : 'Katalog'}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span className="font-bold text-[#244B2B] dark:text-[#E5C358]">
              {isRu ? activeCategory?.nameRu || activeCategory?.name : activeCategory?.name}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full bg-white/80 dark:bg-[#1A281E]/80 border border-[#E9E5DD] dark:border-[#28392B] text-[11px] font-medium shadow-2xs">
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>
              {isRu
                ? 'Нажмите на любой десерт, чтобы увидеть состав и QR-код'
                : 'Tarkib va telefon uchun QR-kodni ko‘rish uchun tort ustiga bosing'}
            </span>
          </div>
        </motion.div>

        {/* Mobil va planshetlar uchun yumaloq Stories-uslubidagi toifalar */}
        <div className="lg:hidden space-y-3">
          <div
            ref={mobileCapsuleRef}
            className="flex items-start gap-2.5 overflow-x-auto scrollbar-none pb-2 pt-1"
          >
            {categories.map((cat) => {
              const isSelected = selectedCategorySlug === cat.slug;
              const imgSrc = cat.imageUrl || CATEGORY_DEFAULT_IMAGES[cat.slug];
              const isBroken = imgSrc ? failedImages[imgSrc] : true;

              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.slug)}
                  className="flex-shrink-0 flex flex-col items-center gap-1.5 w-[78px] text-center cursor-pointer"
                >
                  <div
                    className={`relative w-[56px] h-[56px] rounded-full p-[2px] transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-tr from-[#D4AF37] via-[#F3E29F] to-[#244B2B] shadow-md scale-105'
                        : 'bg-transparent'
                    }`}
                  >
                    <div className="relative w-full h-full rounded-full overflow-hidden bg-white dark:bg-[#121B14] border-2 border-white dark:border-[#1A281E]">
                      {imgSrc && !isBroken ? (
                        <Image
                          src={imgSrc}
                          alt={cat.name}
                          fill
                          unoptimized
                          className="object-cover"
                          sizes="56px"
                          onError={() => markImageFailed(imgSrc)}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-lg bg-[#FAF8F5] dark:bg-[#141F17]">
                          {CATEGORY_ICONS[cat.slug] || '🍰'}
                        </div>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-[10.5px] leading-tight line-clamp-2 transition-colors ${
                      isSelected
                        ? 'font-bold text-[#244B2B] dark:text-[#E5C358]'
                        : 'font-medium text-[#596B5E] dark:text-[#A6B7AA]'
                    }`}
                  >
                    {isRu ? cat.nameRu || cat.name : cat.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* ASOSIY 2 USTUNLI TUZILISH */}
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* CHAP USTUN: SAFIA/MO'JIZA USLUBIDAGI TOIFALAR */}
          <aside className="hidden lg:block w-72 xl:w-80 flex-shrink-0 sticky top-28 space-y-4">
            
            {/* Katalog toifalari qutisi */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="bg-[#FAF8F5] dark:bg-[#141F17] p-5 rounded-3xl border border-[#EAE6DD] dark:border-[#28392B] shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#E4DFD5] dark:border-[#28392B]">
                <h2 className="font-serif font-black text-2xl text-[#1C261E] dark:text-[#F5F2EA] tracking-tight">
                  {isRu ? 'Каталог' : 'Katalog'}
                </h2>
                <span className="text-xs font-bold text-[#AA820A] dark:text-[#E5C358] bg-[#D4AF37]/15 dark:bg-[#D4AF37]/25 px-2.5 py-1 rounded-full">
                  {categories.length} {isRu ? 'кат.' : 'toifa'}
                </span>
              </div>

              <div className="space-y-2 max-h-[calc(100vh-220px)] overflow-y-auto pr-1 scrollbar-none">
                {categories.map((cat) => {
                  const isSelected = selectedCategorySlug === cat.slug;
                  const imgSrc = cat.imageUrl || CATEGORY_DEFAULT_IMAGES[cat.slug];
                  const isBroken = imgSrc ? failedImages[imgSrc] : true;
                  const count = categoryCounts[cat.slug] || 0;

                  return (
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategorySelect(cat.slug)}
                      className={`w-full flex items-center justify-between p-2.5 rounded-2xl transition-all text-left cursor-pointer ${
                        isSelected
                          ? 'bg-[#244B2B] text-white shadow-md scale-[1.01]'
                          : 'bg-white dark:bg-[#1A281E] hover:bg-[#F3EFE6] dark:hover:bg-[#223326] text-[#1C261E] dark:text-[#F5F2EA] border border-[#EAE6DD] dark:border-[#28392B]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative w-11 h-11 rounded-full overflow-hidden flex-shrink-0 border-2 border-white dark:border-[#28392B] shadow-sm bg-white dark:bg-[#121B14]">
                          {imgSrc && !isBroken ? (
                            <Image
                              src={imgSrc}
                              alt={cat.name}
                              fill
                              unoptimized
                              className="object-cover"
                              sizes="44px"
                              onError={() => markImageFailed(imgSrc)}
                            />
                          ) : (
                            <div className="w-full h-full bg-[#F4EFE6] dark:bg-[#121B14] flex items-center justify-center text-base">
                              {CATEGORY_ICONS[cat.slug] || '🍰'}
                            </div>
                          )}
                        </div>

                        <div className="min-w-0">
                          <span className="font-bold text-sm block leading-tight truncate">
                            {isRu ? cat.nameRu || cat.name : cat.name}
                          </span>
                          <span
                            className={`text-[11px] block mt-0.5 font-medium ${
                              isSelected ? 'text-[#D4AF37]' : 'text-[#8C9B90] dark:text-[#A6B7AA]'
                            }`}
                          >
                            {count} {isRu ? 'видов' : 'ta tur'}
                          </span>
                        </div>
                      </div>

                      {isSelected && (
                        <motion.span
                          layoutId="kioskCatDot"
                          className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] mr-2 flex-shrink-0 shadow-xs"
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>

          </aside>

          {/* O'NG USTUN: ASOSIY VITRINA */}
          <main className="flex-1 min-w-0 space-y-5">
            
            {/* Sarlavha, Qidiruv va Sub-filtrlar kartasi */}
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
              className="bg-white dark:bg-[#1A281E] p-5 sm:p-6 rounded-3xl border border-[#E9E5DD] dark:border-[#28392B] shadow-xs space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div>
                  <AnimatePresence mode="wait">
                    <motion.h1
                      key={activeCategory?.slug || 'title'}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.25 }}
                      className="font-serif font-black text-2xl sm:text-3xl text-[#1C261E] dark:text-[#F5F2EA] tracking-tight"
                    >
                      {searchQuery.trim()
                        ? (isRu ? `Поиск: «${searchQuery}»` : `Qidiruv: «${searchQuery}»`)
                        : (isRu ? activeCategory?.nameRu || activeCategory?.name : activeCategory?.name)}
                    </motion.h1>
                  </AnimatePresence>
                  <p className="text-xs sm:text-sm text-[#596B5E] dark:text-[#A6B7AA] mt-0.5">
                    {filteredProducts.length}{' '}
                    {isRu ? 'позиций доступно для выбора' : 'ta sara shirinlik buyurtma uchun tayyor'}
                  </p>
                </div>

                {/* Qidiruv qatori */}
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[#8C9B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isRu ? 'Поиск десерта...' : 'Shirinlik nomini qidiring...'}
                    className="w-full pl-9 pr-8 py-2.5 rounded-2xl bg-[#FBF9F4] dark:bg-[#141F17] border border-[#E9E5DD] dark:border-[#28392B] focus:border-[#244B2B] dark:focus:border-[#D4AF37] text-xs sm:text-sm text-[#1C261E] dark:text-[#F5F2EA] outline-none transition-colors"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C9B90] hover:text-[#1C261E] dark:hover:text-[#F5F2EA] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Sub-filtrlar va Saralash */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-[#F4EFE6] dark:border-[#28392B]">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => setSubFilter('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer active:scale-95 ${
                      subFilter === 'all'
                        ? 'bg-[#244B2B] dark:bg-[#D4AF37] text-white dark:text-[#0F1712] shadow-xs'
                        : 'bg-[#FBF9F4] dark:bg-[#141F17] text-[#1C261E] dark:text-[#F5F2EA] border border-[#E9E5DD] dark:border-[#28392B] hover:bg-white dark:hover:bg-[#223326]'
                    }`}
                  >
                    {isRu ? 'Все' : 'Barchasi'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubFilter(subFilter === 'discounted' ? 'all' : 'discounted')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                      subFilter === 'discounted'
                        ? 'bg-[#B83A3A] text-white shadow-xs'
                        : 'bg-[#FBF9F4] dark:bg-[#141F17] text-[#1C261E] dark:text-[#F5F2EA] border border-[#E9E5DD] dark:border-[#28392B] hover:bg-white dark:hover:bg-[#223326]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isRu ? 'Скидки' : 'Chegirmada'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubFilter(subFilter === 'new' ? 'all' : 'new')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                      subFilter === 'new'
                        ? 'bg-[#244B2B] dark:bg-[#D4AF37] text-white dark:text-[#0F1712] shadow-xs'
                        : 'bg-[#FBF9F4] dark:bg-[#141F17] text-[#1C261E] dark:text-[#F5F2EA] border border-[#E9E5DD] dark:border-[#28392B] hover:bg-white dark:hover:bg-[#223326]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isRu ? 'Новинки' : 'Yangilar'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSubFilter(subFilter === 'popular' ? 'all' : 'popular')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                      subFilter === 'popular'
                        ? 'bg-[#AA820A] text-white shadow-xs'
                        : 'bg-[#FBF9F4] dark:bg-[#141F17] text-[#1C261E] dark:text-[#F5F2EA] border border-[#E9E5DD] dark:border-[#28392B] hover:bg-white dark:hover:bg-[#223326]'
                    }`}
                  >
                    <span>🌟</span>
                    <span>{isRu ? 'Хиты' : 'Mashhurlar'}</span>
                  </button>
                </div>

                {/* Saralash */}
                <div className="flex items-center gap-1.5 text-xs text-[#596B5E] dark:text-[#A6B7AA]">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  <select
                    value={sortOption}
                    onChange={(e) => setSortOption(e.target.value)}
                    className="bg-transparent font-bold text-[#1C261E] dark:text-[#F5F2EA] outline-none cursor-pointer pr-1"
                  >
                    <option value="" className="dark:bg-[#1A281E]">{isRu ? 'По умолчанию' : 'Standart'}</option>
                    <option value="price_asc" className="dark:bg-[#1A281E]">{isRu ? 'Сначала дешевле' : 'Arzonroq'}</option>
                    <option value="price_desc" className="dark:bg-[#1A281E]">{isRu ? 'Сначала дороже' : 'Qimmatroq'}</option>
                  </select>
                </div>
              </div>
            </motion.div>

            {/* Mahsulotlar vitrinasi: Web-saytdagidek cascade & scroll reveal animatsiyalari bilan */}
            {filteredProducts.length > 0 ? (
              <div
                key={`${selectedCategorySlug}-${subFilter}-${sortOption}`}
                className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-3.5 sm:gap-5"
              >
                {filteredProducts.map((product, idx) => {
                  const hasDiscount = product.oldPrice != null && product.oldPrice > product.price;
                  const discountPercent = hasDiscount
                    ? Math.round((1 - product.price / product.oldPrice!) * 100)
                    : 0;
                  const imgBroken = product.imageUrl ? failedImages[product.imageUrl] : true;

                  return (
                    <motion.div
                      key={product.id}
                      initial={{ opacity: 0, y: 22, scale: 0.97 }}
                      whileInView={{ opacity: 1, y: 0, scale: 1 }}
                      viewport={{ once: true, amount: 0.08 }}
                      transition={{
                        duration: 0.42,
                        delay: Math.min((idx % 3) * 0.06, 0.18),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      whileHover={{ y: -6 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedProduct(product)}
                      className="group bg-white dark:bg-[#1A281E] rounded-2xl sm:rounded-3xl border border-[#E9E5DD] dark:border-[#28392B] hover:border-[#D4AF37] shadow-xs hover:shadow-[0_18px_40px_-12px_rgba(36,75,43,0.18)] dark:hover:shadow-[0_18px_40px_-12px_rgba(212,175,55,0.22)] transition-all duration-300 flex flex-col justify-between overflow-hidden relative cursor-pointer"
                    >
                      <div>
                        {/* Rasm va Shohona Mumi Muhrlar */}
                        <div className="relative aspect-square w-full bg-[#F4EFE6] dark:bg-[#121B14] overflow-hidden">
                          {product.imageUrl && !imgBroken ? (
                            <Image
                              src={product.imageUrl}
                              alt={product.name}
                              fill
                              unoptimized
                              priority={idx < 6}
                              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 50vw, 33vw"
                              className="object-cover group-hover:scale-105 transition-transform duration-700 ease-out"
                              onError={() => markImageFailed(product.imageUrl)}
                            />
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-[#596B5E]/40 dark:text-[#A6B7AA]/40 p-4 text-center">
                              <span className="font-serif text-4xl font-bold opacity-35">🍰</span>
                              <span className="text-xs mt-1.5 font-semibold opacity-60">Mo‘jiza 777</span>
                            </div>
                          )}

                          {/* Web-saytdagi kabi nafis oyna yaltirashi (Diagonal shimmer on hover) */}
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent -translate-x-[150%] skew-x-[-20deg] group-hover:translate-x-[250%] transition-transform duration-1000 ease-in-out pointer-events-none z-10" />

                          {/* Zargarona oltin burchaklar (Hoverda chiqadi) */}
                          <div className="hidden sm:block absolute top-2.5 left-2.5 w-3 h-3 border-t-2 border-l-2 border-[#D4AF37] rounded-tl-xs opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-20 -translate-x-1 -translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0" />
                          <div className="hidden sm:block absolute top-2.5 right-2.5 w-3 h-3 border-t-2 border-r-2 border-[#D4AF37] rounded-tr-xs opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-20 translate-x-1 -translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0" />
                          <div className="hidden sm:block absolute bottom-2.5 left-2.5 w-3 h-3 border-b-2 border-l-2 border-[#D4AF37] rounded-bl-xs opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-20 -translate-x-1 translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0" />
                          <div className="hidden sm:block absolute bottom-2.5 right-2.5 w-3 h-3 border-b-2 border-r-2 border-[#D4AF37] rounded-br-xs opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none z-20 translate-x-1 translate-y-1 group-hover:translate-x-0 group-hover:translate-y-0" />

                          {/* O'rtada suzib chiquvchi «Ko'rish» tugmasi */}
                          <div className="hidden sm:flex absolute inset-0 items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10 pointer-events-none">
                            <span className="px-4 py-2 rounded-full bg-white/95 dark:bg-[#1A281E]/95 text-[#1C261E] dark:text-[#F5F2EA] font-bold text-xs shadow-lg border border-[#D4AF37]/50 flex items-center gap-1.5 transform translate-y-2 group-hover:translate-y-0 transition-all duration-300">
                              <Eye className="w-3.5 h-3.5 text-[#D4AF37]" />
                              <span>{isRu ? 'Состав и QR' : 'Tarkibi va QR'}</span>
                            </span>
                          </div>

                          {/* Shohona Qandolat Mumi Muhri (Web-saytdagi WaxSealBadge!) */}
                          <div className="absolute top-2 left-2 flex flex-col items-start gap-1 z-10 pointer-events-none">
                            {hasDiscount ? (
                              <WaxSealBadge
                                variant="ruby"
                                size="sm"
                                label={`-${discountPercent}%`}
                                sublabel="AKSIYA"
                                className="transform -rotate-6 group-hover:rotate-0 transition-transform"
                              />
                            ) : product.isPopular ? (
                              <WaxSealBadge
                                variant="gold"
                                size="sm"
                                label="777"
                                sublabel="SARALANGAN"
                                className="transform -rotate-6 group-hover:rotate-0 transition-transform"
                              />
                            ) : null}

                            {product.isNew && !hasDiscount && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#244B2B] text-white font-bold text-[10px] tracking-wider shadow-xs border border-[#D4AF37]/50">
                                {isRu ? 'Новинка' : 'Yangi'}
                              </span>
                            )}
                          </div>

                          {/* Chap pastki: Tayyorlanish vaqti belgisi (Web-saytdagi uslubda) */}
                          {product.isAvailable && (
                            <div className="absolute bottom-2 left-2 z-10 px-2 py-0.5 rounded-md bg-white/90 dark:bg-[#1A281E]/90 backdrop-blur-sm text-[#1C261E] dark:text-[#F5F2EA] text-[10px] font-semibold flex items-center gap-1 shadow-xs border border-transparent dark:border-[#28392B]">
                              <Clock className="w-3 h-3 text-[#244B2B] dark:text-[#4ADE80]" />
                              <span>{formatPrepTime(product.prepTimeMinutes, locale)}</span>
                            </div>
                          )}
                        </div>

                        {/* Mahsulot nomi va vazni */}
                        <div className="p-3.5 sm:p-4 pb-2">
                          <h3 className="font-serif font-bold text-sm sm:text-base text-[#1C261E] dark:text-[#F5F2EA] group-hover:text-[#244B2B] dark:group-hover:text-[#E5C358] transition-colors leading-snug line-clamp-2 min-h-[2.4rem]">
                            {product.name}
                          </h3>
                          {product.weightLabel && (
                            <span className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA] block mt-0.5 font-medium truncate">
                              {product.weightLabel}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Narx qatori va Sensorli ko'rish tugmasi */}
                      <div className="px-3.5 sm:px-4 pb-3.5 sm:pb-4 pt-2.5 border-t border-[#F4EFE6] dark:border-[#28392B] flex items-center justify-between gap-2">
                        <div className="leading-tight min-w-0">
                          {hasDiscount && (
                            <span className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA] line-through block font-medium truncate">
                              {formatCurrency(product.oldPrice!, locale)}
                            </span>
                          )}
                          <div className="flex items-baseline gap-1">
                            <span className="font-bold text-sm sm:text-base text-[#244B2B] dark:text-[#E5C358] truncate">
                              {formatCurrency(product.price, locale)}
                            </span>
                            {product.unitType === 'KG' && (
                              <span className="text-[10px] text-[#596B5E] dark:text-[#A6B7AA] font-medium">
                                {isRu ? '/ кг' : '/ kg'}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Chiroyli sensorli tugma */}
                        <div className="w-9 h-9 rounded-xl bg-[#244B2B] group-hover:bg-[#D4AF37] text-[#D4AF37] group-hover:text-[#1C261E] flex items-center justify-center transition-all shadow-xs flex-shrink-0">
                          <Eye className="w-4 h-4" />
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white dark:bg-[#1A281E] rounded-3xl border border-[#E9E5DD] dark:border-[#28392B] p-12 text-center space-y-4 shadow-xs"
              >
                <span className="text-5xl block">🧁</span>
                <h3 className="font-serif font-bold text-xl text-[#1C261E] dark:text-[#F5F2EA]">
                  {isRu ? 'Ничего не найдено' : 'Mahsulot topilmadi'}
                </h3>
                <p className="text-xs text-[#596B5E] dark:text-[#A6B7AA] max-w-sm mx-auto">
                  {isRu
                    ? 'Попробуйте сбросить фильтры или выбрать другую категорию'
                    : 'Boshqa toifani tanlang yoki qidiruv so‘zini tozalang'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-[#244B2B] text-white text-xs font-bold hover:bg-[#1A3720] transition-colors cursor-pointer"
                >
                  {isRu ? 'Сбросить фильтр' : 'Barchasini ko‘rish'}
                </button>
              </motion.div>
            )}

          </main>
        </div>
      </div>

      {/* 3. PASTKI STATUS QATORI */}
      <footer className="mt-auto relative z-10 bg-white/90 dark:bg-[#121D15]/95 backdrop-blur-md border-t border-[#E9E5DD] dark:border-[#28392B] px-6 sm:px-12 py-3.5 flex items-center justify-between text-xs text-[#596B5E] dark:text-[#A6B7AA]">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="font-semibold text-[#1C261E] dark:text-[#F5F2EA]">
            {isRu
              ? 'Кондитерский Дом «Mo‘jiza 777» · г. Карши'
              : '«Mo‘jiza 777» Qandolatchilik Uyi · Qarshi shahri'}
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-medium">
            {isRu
              ? '👆 Нажмите на любой торт, чтобы увидеть состав и QR-код'
              : '👆 Tarkib va QR-kodni ko‘rish uchun tort ustiga bosing'}
          </span>
        </div>
      </footer>

      {/* PASTGA TUSHGANIDA CHIQADIGAN YUMSHOQ «TEPAGA» TUGMASI */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 16 }}
            whileTap={{ scale: 0.9 }}
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="fixed bottom-16 right-6 z-40 w-12 h-12 rounded-full bg-[#244B2B] dark:bg-[#D4AF37] text-[#D4AF37] dark:text-[#1C261E] border border-[#D4AF37]/60 shadow-2xl flex items-center justify-center cursor-pointer hover:scale-105 transition-transform"
            title={isRu ? 'Наверх' : 'Tepaga'}
          >
            <ChevronUp className="w-6 h-6" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* 4. ATTRACT MODE: 90 soniya tegilmasa chiqadigan jozibali reklama vitrinasi */}
      <AnimatePresence>
        {isAttractMode && (
          <KioskAttractMode
            products={products}
            locale={locale}
            onWakeUp={() => {
              setIsAttractMode(false);
              resetIdleTimer();
            }}
          />
        )}
      </AnimatePresence>

      {/* 5. TARKIBI, TAFSILOTI VA HAQIQIY QR-KOD MODAL OYNASI */}
      <AnimatePresence>
        {selectedProduct && (
          <KioskProductModal
            product={selectedProduct}
            locale={locale}
            onClose={() => {
              setSelectedProduct(null);
              resetIdleTimer();
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}

export default KioskView;
