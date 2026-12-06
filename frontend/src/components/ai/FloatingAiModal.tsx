'use client';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Send, 
  RefreshCw, 
  Cake, 
  X, 
  ArrowRight, 
  AlertCircle,
  MessageCircle,
  ExternalLink,
  ChevronDown
} from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import { 
  AiChatMessage, 
  AiChatResponse, 
  AiCakeRecommendation 
} from '../../lib/api/types';

interface FloatingAiModalProps {
  locale: 'uz' | 'ru';
  isOpen: boolean;
  onClose: () => void;
}

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendations?: AiCakeRecommendation[];
  timestamp: Date;
}

export function FloatingAiModal({
  locale,
  isOpen,
  onClose,
}: FloatingAiModalProps) {
  const isRu = locale === 'ru';
  const router = useRouter();
  const pathname = usePathname();
  const isCakeBuilder = pathname?.includes('cake-builder');

  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initialGreeting = useMemo(() => {
    if (isCakeBuilder) {
      return isRu
        ? 'Здравствуйте! 🎂 Добро пожаловать в конструктор тортов! Опишите желаемый торт: повод, вкусы или стиль оформления. Я моментально подберу самые подходящие варианты из нашего каталога!'
        : 'Assalomu alaykum! 🎂 Maxsus tort bo‘limimizga xush kelibsiz! Qanday marosim yoki kim uchun qidiryapsiz? O‘z xohishingizni erkin yozing (masalan: «Onamga mevali, unchalik shirin bo‘lmagan nafis tort» yoki «Bolalar tug‘ilgan kuniga shokoladli»). Men katalogimizdan eng mosini topib beraman!';
    }
    return isRu
      ? 'Здравствуйте! 🧁 Добро пожаловать в кондитерский дом «Mo‘jiza 777»! Чем могу вам помочь? Подскажу по ассортименту десертов и тортов, условиям доставки, графику работы и филиалам в Карши. Задайте любой вопрос!'
      : 'Assalomu alaykum! 🧁 «Mo‘jiza 777» shirinliklar uyiga xush kelibsiz! Sizga qanday yordam bera olaman? Tortlar va shirinliklar tanlash, yetkazib berish shartlari, filiallarimiz yoki boshqa istalgan savolingizni bering — bajonidil yordam beraman!';
  }, [isCakeBuilder, isRu]);

  const placeholderText = useMemo(() => {
    if (isCakeBuilder) {
      return isRu
        ? 'Опишите торт: для кого, какой вкус или повод...'
        : 'Tort haqida yozing: qanday ta‘m, kim uchun yoki bayram...';
    }
    return isRu
      ? 'Спросите про десерты, доставку, филиалы...'
      : 'Savolingizni yozing: shirinliklar, yetkazib berish, filiallar...';
  }, [isCakeBuilder, isRu]);

  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: initialGreeting,
      timestamp: new Date(),
    },
  ]);

  // Sahifa o'zgarganda xabarni moslashtirish (faqat suhbat boshlanmagan bo'lsa)
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length <= 1) {
        return [
          {
            id: 'welcome',
            role: 'assistant',
            text: initialGreeting,
            timestamp: new Date(),
          },
        ];
      }
      return prev;
    });
  }, [initialGreeting]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom('smooth');
      setTimeout(() => inputRef.current?.focus(), 250);
    }
  }, [messages, isLoading, isOpen]);

  const handleSendMessage = async (textToSend?: string) => {
    const rawText = textToSend ?? inputValue;
    const text = rawText.trim();
    if (!text || isLoading) return;

    setErrorMessage(null);
    setInputValue('');

    const userMsg: MessageItem = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setIsLoading(true);

    const historyPayload: AiChatMessage[] = newMessages
      .slice(-6)
      .map((m) => ({
        role: m.role,
        content: m.text,
      }));

    try {
      const response = await fetch('/api/public/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept-Language': locale,
        },
        body: JSON.stringify({
          message: text,
          history: historyPayload,
        }),
      });

      if (!response.ok) {
        throw new Error(isRu ? 'Сервер AI временно недоступен' : 'AI xizmati vaqtincha band');
      }

      const data: AiChatResponse = await response.json();

      const assistantMsg: MessageItem = {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        text: data.replyText || (isRu ? 'Вот подходящие варианты для вас:' : 'Siz uchun mos keladigan variantlar:'),
        recommendations: data.recommendedCakes || [],
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      const fallbackError = isRu
        ? 'Извините, произошла ошибка связи. Пожалуйста, попробуйте еще раз.'
        : 'Kechirasiz, aloqa uzildi. Iltimos, qayta urinib ko‘ring.';
      setErrorMessage(fallbackError);
    } finally {
      setIsLoading(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  };

  const handleResetChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: initialGreeting,
        timestamp: new Date(),
      },
    ]);
    setErrorMessage(null);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Mobil uchun xiralashtiruvchi foni (Backdrop) */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs z-50 sm:hidden"
          />

          {/* Asosiy suzuvchi oyna */}
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-0 sm:bottom-20 right-0 sm:right-6 z-50 w-full sm:w-[420px] max-w-[100vw] h-[80vh] sm:h-[580px] max-h-[720px] rounded-t-3xl sm:rounded-3xl border border-[#D4AF37]/40 dark:border-[#D4AF37]/30 bg-gradient-to-b from-white via-[#FCFBF8] to-[#FBF8F1] dark:from-[#17251B] dark:via-[#132017] dark:to-[#0F1A12] shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Mobilda yopishga qulay tutqich (Drag Indicator) */}
            <div className="w-10 h-1 bg-black/20 dark:bg-white/25 rounded-full mx-auto my-1.5 sm:hidden flex-shrink-0" />

            {/* Header */}
            <div className="px-5 py-3.5 border-b border-[#E9E5DD]/80 dark:border-[#28392B] flex items-center justify-between bg-gradient-to-r from-[#244B2B]/10 via-transparent to-[#D4AF37]/15 dark:from-[#244B2B]/30 dark:to-[#D4AF37]/10 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#244B2B] text-[#D4AF37] flex items-center justify-center shadow-md relative flex-shrink-0">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                  <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-[#17251B]" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-serif font-black text-sm sm:text-base text-[#1C261E] dark:text-[#F5F2EA]">
                      Mo‘jiza AI
                    </h3>
                    <span className="text-[10px] font-sans font-bold px-2 py-0.5 rounded-full bg-[#D4AF37]/25 text-[#8A6232] dark:text-[#F5E6B3]">
                      {isRu ? 'Консультант' : 'Maslahatchi'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#596B5E] dark:text-[#A6B7AA]">
                    {isRu ? 'Онлайн · Отвечает за 1 секунду' : 'Onlayn · 1 soniyada javob beradi'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleResetChat}
                  title={isRu ? 'Очистить' : 'Yangilash'}
                  className="p-2 rounded-xl text-[#596B5E] dark:text-[#A6B7AA] hover:bg-[#244B2B]/10 hover:text-[#244B2B] dark:hover:text-[#D4AF37] transition-all cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  title={isRu ? 'Закрыть' : 'Yopish'}
                  className="p-2 rounded-xl text-[#596B5E] dark:text-[#A6B7AA] hover:bg-red-500/10 hover:text-red-500 transition-all cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Xabarlar maydoni */}
            <div ref={chatContainerRef} className="flex-1 p-4 space-y-3.5 overflow-y-auto scrollbar-thin scrollbar-thumb-[#D4AF37]/30">
              
              {/* Xabarlar */}
              {messages.map((msg) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'} space-y-2`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${
                        isAssistant
                          ? 'bg-white dark:bg-[#1E2E21] border border-[#E9E5DD] dark:border-[#2B3E2F] text-[#1C261E] dark:text-[#F5F2EA] shadow-xs'
                          : 'bg-[#244B2B] text-white shadow-sm rounded-br-none'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* AI tavsiya qilgan tort kartochkalari */}
                    {isAssistant && msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="w-full pt-1 space-y-2">
                        <div className="text-[11px] font-bold text-[#8A6232] dark:text-[#E5C358] flex items-center gap-1">
                          <Cake className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>
                            {isRu
                              ? `Рекомендации (${msg.recommendations.length} шт.):`
                              : `Tavsiya etilgan tortlar (${msg.recommendations.length} ta):`}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 gap-2.5">
                          {msg.recommendations.map((cake) => (
                            <div
                              key={cake.id}
                              className="bg-white dark:bg-[#1E2E21] rounded-xl border border-[#E9E5DD] dark:border-[#2B3E2F] p-2.5 shadow-xs hover:border-[#D4AF37] transition-all flex gap-3 items-center group"
                            >
                              {/* Kichik rasm */}
                              <div className="relative w-16 h-16 rounded-lg overflow-hidden bg-[#FBF9F4] dark:bg-[#141F17] flex-shrink-0 border border-[#E9E5DD]/60">
                                {cake.imageUrl ? (
                                  <Image
                                    src={cake.imageUrl}
                                    alt={cake.name}
                                    fill
                                    className="object-cover group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[#8C9B90]">
                                    <Cake className="w-6 h-6" />
                                  </div>
                                )}
                              </div>

                              {/* Ma'lumot */}
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-xs text-[#1C261E] dark:text-[#F5F2EA] truncate">
                                  {cake.name}
                                </h4>

                                {cake.matchReason && (
                                  <p className="text-[10px] text-[#8A6232] dark:text-[#F5E6B3] line-clamp-1 mt-0.5">
                                    ✨ {cake.matchReason}
                                  </p>
                                )}

                                <div className="flex items-center justify-between gap-1 mt-1.5">
                                  <span className="font-bold text-xs text-[#244B2B] dark:text-[#E5C358]">
                                    {formatCurrency(cake.price, locale)}
                                  </span>

                                  <div className="flex items-center gap-1.5">
                                    <Link
                                      href={`/${locale}/product/${cake.slug}`}
                                      onClick={onClose}
                                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#FBF9F4] dark:bg-[#141F17] text-[#244B2B] dark:text-[#D4AF37] border border-[#E9E5DD] dark:border-[#28392B] hover:border-[#D4AF37] transition-all flex items-center gap-0.5"
                                    >
                                      <span>{isRu ? 'Инфо' : 'Ko‘rish'}</span>
                                      <ArrowRight className="w-2.5 h-2.5" />
                                    </Link>

                                    <Link
                                      href={`/${locale}/cake-builder`}
                                      onClick={onClose}
                                      className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#244B2B] dark:bg-[#D4AF37] text-white dark:text-[#0F1712] hover:opacity-90 transition-all flex items-center gap-0.5"
                                    >
                                      <span>{isRu ? 'Заказ' : 'Buyurtma'}</span>
                                    </Link>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Yuklanish animatsiyasi */}
              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-[#596B5E] dark:text-[#A6B7AA] bg-white dark:bg-[#1E2E21] border border-[#E9E5DD] dark:border-[#2B3E2F] rounded-2xl px-3.5 py-2.5 max-w-[260px] shadow-xs">
                  <div className="flex gap-1 items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-[11px]">{isRu ? 'Mo‘jiza AI думает...' : 'Mo‘jiza AI qidirmoqda...'}</span>
                </div>
              )}

              {/* Xatolik */}
              {errorMessage && (
                <div className="p-2.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-[11px] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    className="font-bold underline cursor-pointer"
                  >
                    {isRu ? 'Повторить' : 'Qayta urinish'}
                  </button>
                </div>
              )}
            </div>

            {/* Input Forma */}
            <div className="p-2.5 sm:p-3 border-t border-[#E9E5DD]/80 dark:border-[#28392B] bg-white/80 dark:bg-[#17251B]/80 backdrop-blur-xs flex-shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={placeholderText}
                  disabled={isLoading}
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E9E5DD] dark:border-[#28392B] bg-[#FBF9F4] dark:bg-[#141F17] text-xs text-[#1C261E] dark:text-[#F5F2EA] placeholder:text-[#8C9B90] focus:outline-none focus:border-[#244B2B] dark:focus:border-[#D4AF37] transition-all disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  className="w-9 h-9 rounded-xl bg-[#244B2B] dark:bg-[#D4AF37] text-white dark:text-[#0F1712] flex items-center justify-center hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-xs flex-shrink-0 cursor-pointer"
                  title={isRu ? 'Отправить' : 'Yuborish'}
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
