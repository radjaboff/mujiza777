'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { 
  X, 
  Sparkles, 
  Clock, 
  Cake, 
  ShieldCheck, 
  QrCode, 
  AlertTriangle,
  Leaf,
  Flame
} from 'lucide-react';
import { ProductCard, ProductDetail } from '../../lib/api/types';
import { ALL_DEMO_PRODUCTS } from '../../lib/products-data';
import { formatCurrency, formatPrepTime } from '../../lib/format';
import { QrCodeSvg } from './QrCodeSvg';
import { WaxSealBadge } from '../ui/WaxSealBadge';

interface KioskProductModalProps {
  product: ProductCard | ProductDetail;
  locale: 'uz' | 'ru';
  onClose: () => void;
  siteBaseUrl?: string;
}

export function KioskProductModal({
  product,
  locale,
  onClose,
  siteBaseUrl = 'https://mujiza777.uz',
}: KioskProductModalProps) {
  const isRu = locale === 'ru';
  const [fullDetails, setFullDetails] = useState<ProductDetail | null>(null);
  const [activeImage, setActiveImage] = useState<string>(product.imageUrl || '');
  const [mainImgError, setMainImgError] = useState<boolean>(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [secondsRemaining, setSecondsRemaining] = useState<number>(45);

  // To'liq tafsilotlarni backenddan yoki lokal katalogdan yuklash
  useEffect(() => {
    let active = true;
    setActiveImage(product.imageUrl || '');
    setMainImgError(false);

    const demoMatch = ALL_DEMO_PRODUCTS.find((d) => d.slug === product.slug || d.id === product.id);
    if (demoMatch) {
      setFullDetails(demoMatch);
    }

    fetch(`/api/public/products/${product.slug}?lang=${locale}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: ProductDetail | null) => {
        if (active && data) {
          setFullDetails(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [product, locale]);

  // Modal ochilganda 45 soniya harakatsizlikdan so'ng o'z-o'zidan yopilish taymeri
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          onClose();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [onClose]);

  const handleTouch = () => {
    setSecondsRemaining(45);
  };

  const detail = fullDetails || (product as ProductDetail);
  const rawImages = [
    ...(product.imageUrl ? [product.imageUrl] : []),
    ...(detail.imageUrls || []),
  ];
  const galleryImages = rawImages
    .filter((img) => img && typeof img === 'string' && img.trim().length > 0 && !failedImages[img])
    .filter((img, idx, arr) => arr.indexOf(img) === idx);

  const displayName = isRu ? (detail.nameRu || product.name) : product.name;
  const displayDesc = isRu ? (detail.descriptionRu || detail.description) : detail.description;
  const displayIngredients = isRu ? (detail.ingredientsRu || detail.ingredients) : detail.ingredients;

  const hasDiscount = product.oldPrice != null && product.oldPrice > product.price;
  const discountPercent = hasDiscount
    ? Math.round((1 - product.price / product.oldPrice!) * 100)
    : 0;

  const mobileProductUrl = `${siteBaseUrl}/${locale}/product/${product.slug}`;

  return (
    <div
      onClick={onClose}
      onTouchStart={handleTouch}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-8 lg:p-12 select-none"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 24 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        onClick={(e) => {
          e.stopPropagation();
          handleTouch();
        }}
        className="relative w-full max-w-6xl max-h-[92vh] overflow-y-auto bg-[#FFFDF9] dark:bg-[#141F17] border-2 border-[#D4AF37]/50 rounded-3xl p-6 sm:p-10 text-[#1C261E] dark:text-[#F5F2EA] shadow-[0_25px_80px_rgba(0,0,0,0.45)] scrollbar-none"
      >
        {/* Yuqori sarlavha va Yopish tugmasi */}
        <div className="flex items-center justify-between pb-4 border-b border-[#E9E5DD] dark:border-[#28392B] mb-6">
          <div className="flex items-center gap-2 text-xs sm:text-sm text-[#AA820A] dark:text-[#D4AF37] font-bold">
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span>MO‘JIZA 777 · {isRu ? 'ПОДРОБНЕЕ О ДЕСЕРТЕ' : 'MAHSULOT TAFSILOTI'}</span>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-[11px] sm:text-xs text-[#596B5E] dark:text-[#8C9B90] hidden sm:inline">
              {isRu ? `Автозакрытие: ${secondsRemaining}с` : `Avto-yopilish: ${secondsRemaining} soniya`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-2xl bg-[#F4EFE6] dark:bg-white/10 hover:bg-[#244B2B] dark:hover:bg-[#D4AF37] text-[#1C261E] dark:text-white hover:text-white dark:hover:text-[#1C261E] font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer active:scale-95"
            >
              <X className="w-4 h-4" />
              <span>{isRu ? 'Закрыть' : 'Yopish'}</span>
            </button>
          </div>
        </div>

        {/* Modal tanasi (2 ustun) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          
          {/* Chap ustun: Katta rasm va WaxSeal muhr */}
          <div className="lg:col-span-6 space-y-4">
            <div className="relative w-full h-80 sm:h-96 lg:h-[440px] rounded-3xl overflow-hidden bg-[#F4EFE6] dark:bg-[#1A281E] border border-[#E9E5DD] dark:border-[#D4AF37]/40 shadow-xl">
              {activeImage && !mainImgError ? (
                <Image
                  src={activeImage}
                  alt={displayName}
                  fill
                  unoptimized
                  className="object-cover"
                  onError={() => setMainImgError(true)}
                  priority
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-[#596B5E]/40 dark:text-[#D4AF37]/40 gap-2">
                  <Cake className="w-20 h-20 opacity-40" />
                  <span className="font-serif font-bold text-sm opacity-60">Mo‘jiza 777</span>
                </div>
              )}

              {/* Shohona Mumi Muhr */}
              <div className="absolute top-3.5 left-3.5 flex flex-col items-start gap-1.5 z-10">
                {hasDiscount ? (
                  <WaxSealBadge variant="ruby" size="md" label={`-${discountPercent}%`} sublabel="AKSIYA" />
                ) : product.isPopular ? (
                  <WaxSealBadge variant="gold" size="md" label="777" sublabel="SARALANGAN" />
                ) : null}

                {product.isNew && !hasDiscount && (
                  <span className="px-3 py-1 rounded-full bg-[#244B2B] text-white font-black text-xs uppercase tracking-wider shadow-md border border-[#D4AF37]/60">
                    {isRu ? 'Новинка' : 'Yangi'}
                  </span>
                )}
              </div>
            </div>

            {/* Galereya rasmlari (faqat 1 tadan ortiq to'g'ri rasm bo'lsa ko'rsatamiz) */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-none">
                {galleryImages.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setActiveImage(img);
                      setMainImgError(false);
                    }}
                    className={`relative w-20 h-20 rounded-2xl overflow-hidden border-2 transition-all flex-shrink-0 cursor-pointer ${
                      activeImage === img
                        ? 'border-[#D4AF37] scale-105 shadow-md'
                        : 'border-[#E9E5DD] dark:border-white/20 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <Image
                      src={img}
                      alt=""
                      fill
                      unoptimized
                      className="object-cover"
                      onError={() => {
                        setFailedImages((prev) => ({ ...prev, [img]: true }));
                      }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* O'ng ustun: Tafsilotlar, Tarkib va haqiqiy QR-kod */}
          <div className="lg:col-span-6 space-y-5">
            <div>
              <span className="text-xs font-bold text-[#AA820A] dark:text-[#D4AF37] uppercase tracking-wider block mb-1">
                {detail.categoryName || (isRu ? 'Торты и сладости' : 'Tortlar va shirinliklar')}
              </span>
              <h2 className="font-serif font-black text-2xl sm:text-4xl text-[#1C261E] dark:text-white tracking-tight leading-tight">
                {displayName}
              </h2>
            </div>

            {/* Narx va Og'irlik bloki */}
            <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] flex items-center justify-between shadow-2xs">
              <div>
                <span className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA] block">
                  {isRu ? 'Стоимость в кондитерской:' : 'Do‘kondagi narxi:'}
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-2xl sm:text-3xl font-black text-[#244B2B] dark:text-[#E5C358]">
                    {formatCurrency(product.price, locale)}
                  </span>
                  {hasDiscount && (
                    <span className="text-base text-[#8C9B90] line-through">
                      {formatCurrency(product.oldPrice!, locale)}
                    </span>
                  )}
                </div>
              </div>

              {product.weightLabel && (
                <div className="text-right">
                  <span className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA] block">
                    {isRu ? 'Вес / Порция:' : 'Vazni / Porsiya:'}
                  </span>
                  <span className="text-base sm:text-lg font-bold text-[#1C261E] dark:text-white">
                    {product.weightLabel}
                  </span>
                </div>
              )}
            </div>

            {/* Tayyorlik, Kaloriya va Kafolat */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-[#244B2B] dark:text-[#D4AF37] flex-shrink-0" />
                <span className="font-semibold">
                  {formatPrepTime(product.prepTimeMinutes, locale)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
                <span className="font-semibold">{isRu ? '100% натурально · Халяль' : '100% tabiiy · Halol'}</span>
              </div>
              {detail.calories && (
                <div className="p-3 rounded-xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] flex items-center gap-2.5">
                  <Flame className="w-4 h-4 text-amber-500 flex-shrink-0" />
                  <span className="font-semibold">{detail.calories} kkal / 100g</span>
                </div>
              )}
              {detail.shelfLifeHours && (
                <div className="p-3 rounded-xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] flex items-center gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#D4AF37] flex-shrink-0" />
                  <span className="font-semibold">
                    {isRu ? `Хранение: ${detail.shelfLifeHours} ч` : `Saqlash: ${detail.shelfLifeHours} soat`}
                  </span>
                </div>
              )}
            </div>

            {/* Tavsifi */}
            {displayDesc && (
              <div>
                <h4 className="text-xs font-bold text-[#AA820A] dark:text-[#D4AF37] uppercase tracking-wider mb-1.5">
                  {isRu ? 'Описание десерта' : 'Tort haqida'}
                </h4>
                <p className="text-xs sm:text-sm text-[#596B5E] dark:text-[#C8D6CA] leading-relaxed">
                  {displayDesc}
                </p>
              </div>
            )}

            {/* Tarkibi va Masalliqlar */}
            {displayIngredients && (
              <div>
                <h4 className="text-xs font-bold text-[#AA820A] dark:text-[#D4AF37] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Leaf className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>{isRu ? 'Натуральный состав' : 'Tarkibi va masalliqlar'}</span>
                </h4>
                <div className="p-3.5 rounded-2xl bg-white dark:bg-white/5 border border-[#E9E5DD] dark:border-[#28392B] text-xs text-[#1C261E] dark:text-[#E5F0E7] leading-relaxed">
                  {displayIngredients}
                </div>
              </div>
            )}

            {/* Allergenlar */}
            {product.allergens && product.allergens.length > 0 && (
              <div className="flex items-center gap-2 text-[11px] text-[#8A6232] dark:text-[#E5C358] bg-[#D4AF37]/15 p-3 rounded-xl border border-[#D4AF37]/30">
                <AlertTriangle className="w-4 h-4 flex-shrink-0 text-[#D4AF37]" />
                <span>
                  {isRu ? 'Аллергены: ' : 'Allergiya beruvchi masalliqlar: '}
                  <strong>{product.allergens.join(', ')}</strong>
                </span>
              </div>
            )}

            {/* TELEFONGA SAQLASH UCHUN HAQIQIY QR KOD BLOKI (Bridge to Mobile) */}
            <div className="mt-4 p-4 rounded-2xl bg-gradient-to-r from-[#244B2B] to-[#142B18] text-white border border-[#D4AF37]/60 flex items-center gap-5 shadow-lg">
              <QrCodeSvg value={mobileProductUrl} size={118} />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-[#F5E6B3]">
                  <QrCode className="w-4 h-4 text-[#D4AF37]" />
                  <span>{isRu ? 'Откройте на телефоне' : 'O‘z telefoningizda oching'}</span>
                </div>
                <p className="text-[11px] sm:text-xs text-[#DDE8DF] leading-relaxed">
                  {isRu
                    ? 'Наведите камеру смартфона на QR-код, чтобы сохранить торт, отправить друзьям или заказать доставку.'
                    : 'Kamerangizni ushbu QR-kodga to‘g‘rilang — aynan shu tort telefoningizda ochiladi, uni saqlab olishingiz yoki buyurtma berishingiz mumkin.'}
                </p>
              </div>
            </div>

          </div>
        </div>
      </motion.div>
    </div>
  );
}

export default KioskProductModal;
