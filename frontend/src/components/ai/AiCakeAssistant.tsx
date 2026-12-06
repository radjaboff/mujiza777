'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Sparkles, 
  Send, 
  RefreshCw, 
  Cake, 
  Check, 
  ChevronDown, 
  ChevronUp, 
  ArrowRight, 
  AlertCircle,
  HelpCircle,
  Heart
} from 'lucide-react';
import { formatCurrency } from '../../lib/format';
import { 
  AiChatMessage, 
  AiChatResponse, 
  AiCakeRecommendation 
} from '../../lib/api/types';

interface AiCakeAssistantProps {
  locale: 'uz' | 'ru';
  /** Foydalanuvchi tavsiya etilgan tortni konstruktorga tanlaganda chaqiriladi */
  onApplyToBuilder?: (cake: AiCakeRecommendation) => void;
  className?: string;
  defaultOpen?: boolean;
}

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  recommendations?: AiCakeRecommendation[];
  timestamp: Date;
}

export function AiCakeAssistant({
  locale,
  onApplyToBuilder,
  className = '',
  defaultOpen = true,
}: AiCakeAssistantProps) {
  const isRu = locale === 'ru';
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [appliedCakeId, setAppliedCakeId] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const initialGreeting = isRu
    ? 'Здравствуйте! 🎂 Добро пожаловать в раздел индивидуального заказа! Опишите желаемый торт: повод, любимые вкусы или стиль оформления. Я подберу лучшие варианты из нашего каталога и помогу добавить их в заявку!'
    : 'Assalomu alaykum! 🎂 Maxsus tort bo‘limimizga xush kelibsiz! Qanday marosim yoki kim uchun tort qidiryapsiz? O‘z xohishingizni erkin yozing (masalan: «Onamga mevali, unchalik shirin bo‘lmagan nafis tort» yoki «Bolalar tug‘ilgan kuniga shokoladli»). Men sizga katalogimizdan eng mosini topib beraman va arizangizga biriktirib beraman!';

  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: initialGreeting,
      timestamp: new Date(),
    },
  ]);

  const chatContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isFirstRender = useRef(true);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior,
      });
    }
  };

  useEffect(() => {
    // Sahifa birinchi marta ochilganda butun sahifani pastga tortib ketmasligi uchun birinchi renderda scroll qilinmaydi
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    if (isOpen) {
      scrollToBottom('smooth');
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

    // AI API uchun faqat so'nggi 6 ta xabardan foydalanamiz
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
    } catch (err) {
      const fallbackError = isRu
        ? 'Извините, не удалось связаться с AI-помощником. Пожалуйста, попробуйте еще раз.'
        : 'Kechirasiz, AI yordamchi bilan aloqa uzildi. Iltimos, qayta urinib ko‘ring.';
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
    setAppliedCakeId(null);
  };

  const handleApply = (cake: AiCakeRecommendation) => {
    setAppliedCakeId(cake.id);
    if (onApplyToBuilder) {
      onApplyToBuilder(cake);
    }
    setTimeout(() => setAppliedCakeId(null), 3000);
  };

  return (
    <div
      className={`rounded-3xl border border-[#D4AF37]/40 dark:border-[#D4AF37]/30 bg-gradient-to-b from-white via-[#FCFBF8] to-[#FBF8F1] dark:from-[#17251B] dark:via-[#132017] dark:to-[#0F1A12] shadow-xl overflow-hidden transition-all ${className}`}
    >
      {/* AI Header */}
      <div className="px-5 py-4 sm:px-6 sm:py-5 border-b border-[#E9E5DD]/80 dark:border-[#28392B] flex items-center justify-between bg-gradient-to-r from-[#244B2B]/5 via-transparent to-[#D4AF37]/10 dark:from-[#244B2B]/20 dark:to-[#D4AF37]/5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#244B2B] text-[#D4AF37] flex items-center justify-center shadow-md relative flex-shrink-0">
            <Sparkles className="w-5 h-5 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white dark:border-[#17251B]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-serif font-black text-base sm:text-lg text-[#1C261E] dark:text-[#F5F2EA] flex items-center gap-1.5">
                <span>Mo‘jiza AI</span>
                <span className="text-xs font-sans font-bold px-2 py-0.5 rounded-full bg-[#D4AF37]/25 text-[#8A6232] dark:text-[#F5E6B3]">
                  {isRu ? 'Консультант' : 'Tort Maslahatchisi'}
                </span>
              </h3>
            </div>
            <p className="text-[11px] sm:text-xs text-[#596B5E] dark:text-[#A6B7AA]">
              {isRu
                ? 'Напишите пожелание — AI найдет идеальный торт из базы'
                : 'Xohishingizni yozing — AI katalogdagi eng mos tortlarni topib beradi'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleResetChat}
            title={isRu ? 'Очистить диалог' : 'Suhbatni yangilash'}
            className="p-2 rounded-xl text-[#596B5E] dark:text-[#A6B7AA] hover:bg-[#244B2B]/10 hover:text-[#244B2B] dark:hover:text-[#D4AF37] transition-all cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(!isOpen)}
            className="p-2 rounded-xl text-[#596B5E] dark:text-[#A6B7AA] hover:bg-[#244B2B]/10 hover:text-[#244B2B] dark:hover:text-[#D4AF37] transition-all cursor-pointer"
          >
            {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25 }}
            className="flex flex-col"
          >
            {/* Chat Content Body */}
            <div ref={chatContainerRef} className="p-3.5 sm:p-6 space-y-3.5 sm:space-y-4 max-h-[460px] sm:max-h-[520px] overflow-y-auto scrollbar-thin scrollbar-thumb-[#D4AF37]/30">
              
              {/* Xabarlar ro'yxati */}
              {messages.map((msg) => {
                const isAssistant = msg.role === 'assistant';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isAssistant ? 'items-start' : 'items-end'} space-y-2.5`}
                  >
                    <div
                      className={`max-w-[92%] sm:max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                        isAssistant
                          ? 'bg-white dark:bg-[#1E2E21] border border-[#E9E5DD] dark:border-[#2B3E2F] text-[#1C261E] dark:text-[#F5F2EA] shadow-sm'
                          : 'bg-[#244B2B] text-white shadow-md rounded-br-none'
                      }`}
                    >
                      {msg.text}
                    </div>

                    {/* AI tavsiya qilgan tort kartochkalari */}
                    {isAssistant && msg.recommendations && msg.recommendations.length > 0 && (
                      <div className="w-full pt-1 space-y-2.5">
                        <div className="text-[11px] font-bold text-[#8A6232] dark:text-[#E5C358] flex items-center gap-1.5">
                          <Cake className="w-3.5 h-3.5 text-[#D4AF37]" />
                          <span>
                            {isRu
                              ? `Найдено подходящих тортов: ${msg.recommendations.length} шт.`
                              : `Siz uchun mos keladigan tortlar: ${msg.recommendations.length} ta`}
                          </span>
                        </div>

                        <div className="flex overflow-x-auto gap-3 pb-2 pt-1 -mx-2 px-2 snap-x snap-mandatory sm:grid sm:grid-cols-2 md:grid-cols-3 sm:overflow-visible sm:mx-0 sm:px-0 sm:pb-0 scrollbar-none">
                          {msg.recommendations.map((cake) => {
                            const isApplied = appliedCakeId === cake.id;
                            return (
                              <div
                                key={cake.id}
                                className="w-[230px] sm:w-auto flex-shrink-0 snap-start bg-white dark:bg-[#1E2E21] rounded-2xl border border-[#E9E5DD] dark:border-[#2B3E2F] p-3 shadow-sm hover:shadow-md hover:border-[#D4AF37] transition-all flex flex-col justify-between group"
                              >
                                <div>
                                  {/* Rasm */}
                                  <div className="relative w-full h-32 rounded-xl overflow-hidden bg-[#FBF9F4] dark:bg-[#141F17] mb-2.5">
                                    {cake.imageUrl ? (
                                      <Image
                                        src={cake.imageUrl}
                                        alt={cake.name}
                                        fill
                                        sizes="(max-width: 640px) 230px, 300px"
                                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-[#8C9B90]">
                                        <Cake className="w-8 h-8" />
                                      </div>
                                    )}
                                    {cake.weightLabel && (
                                      <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-md bg-black/60 text-white text-[10px] font-medium backdrop-blur-xs">
                                        {cake.weightLabel}
                                      </span>
                                    )}
                                  </div>

                                  {/* Tort nomi va Moslik sababi */}
                                  <h4 className="font-bold text-xs sm:text-sm text-[#1C261E] dark:text-[#F5F2EA] line-clamp-1 mb-1">
                                    {cake.name}
                                  </h4>

                                  {cake.matchReason && (
                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#D4AF37]/15 text-[#8A6232] dark:text-[#F5E6B3] text-[10px] font-medium mb-2 leading-tight">
                                      <Sparkles className="w-2.5 h-2.5 text-[#D4AF37] flex-shrink-0" />
                                      <span className="line-clamp-2">{cake.matchReason}</span>
                                    </div>
                                  )}

                                  {/* Narx */}
                                  <div className="flex items-baseline gap-1.5 mb-2.5">
                                    <span className="font-bold text-xs sm:text-sm text-[#244B2B] dark:text-[#E5C358]">
                                      {formatCurrency(cake.price, locale)}
                                    </span>
                                    {cake.oldPrice && cake.oldPrice > cake.price && (
                                      <span className="text-[10px] text-[#8C9B90] line-through">
                                        {formatCurrency(cake.oldPrice, locale)}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Harakat tugmalari */}
                                <div className="space-y-1.5 pt-1 border-t border-[#E9E5DD]/60 dark:border-[#28392B]/60">
                                  {onApplyToBuilder && (
                                    <button
                                      type="button"
                                      onClick={() => handleApply(cake)}
                                      className={`w-full py-2 px-2.5 min-h-[38px] rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-95 ${
                                        isApplied
                                          ? 'bg-emerald-600 text-white'
                                          : 'bg-[#244B2B] text-white hover:bg-[#1A3720] shadow-xs'
                                      }`}
                                    >
                                      {isApplied ? (
                                        <>
                                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                                          <span>{isRu ? 'Выбрано!' : 'Tanlandi!'}</span>
                                        </>
                                      ) : (
                                        <>
                                          <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                                          <span>
                                            {isRu ? 'Использовать в заказе' : 'Buyurtmaga tanlash'}
                                          </span>
                                        </>
                                      )}
                                    </button>
                                  )}

                                  <Link
                                    href={`/${locale}/product/${cake.slug}`}
                                    target="_blank"
                                    className="w-full py-1.5 px-2 min-h-[30px] rounded-xl text-[11px] font-medium text-center text-[#596B5E] dark:text-[#A6B7AA] hover:text-[#244B2B] dark:hover:text-[#D4AF37] hover:bg-[#FBF9F4] dark:hover:bg-[#141F17] transition-all flex items-center justify-center gap-1 active:scale-95"
                                  >
                                    <span>{isRu ? 'Подробнее о торте' : 'Batafsil ko‘rish'}</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </Link>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Yuklanish holati */}
              {isLoading && (
                <div className="flex items-center gap-2 text-xs text-[#596B5E] dark:text-[#A6B7AA] bg-white dark:bg-[#1E2E21] border border-[#E9E5DD] dark:border-[#2B3E2F] rounded-2xl px-4 py-3 max-w-[280px] shadow-sm">
                  <div className="flex gap-1 items-center">
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span>{isRu ? 'Mo‘jiza AI подбирает торты...' : 'Mo‘jiza AI eng mosini qidirmoqda...'}</span>
                </div>
              )}

              {/* Xatolik xabari */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-300 text-xs flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendMessage()}
                    className="font-bold underline cursor-pointer text-xs"
                  >
                    {isRu ? 'Повторить' : 'Qayta urinish'}
                  </button>
                </div>
              )}
            </div>

            {/* Input Form */}
            <div className="p-3 sm:p-4 border-t border-[#E9E5DD]/80 dark:border-[#28392B] bg-white/70 dark:bg-[#17251B]/70 backdrop-blur-xs">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <div className="relative flex-1">
                  <input
                    ref={inputRef}
                    type="text"
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    placeholder={
                      isRu
                        ? 'Опишите торт: для кого, какой вкус или повод...'
                        : 'Tort haqida yozing: qanday ta‘m, kim uchun yoki bayram...'
                    }
                    disabled={isLoading}
                    className="w-full pl-4 pr-10 py-3 rounded-2xl border border-[#E9E5DD] dark:border-[#28392B] bg-[#FBF9F4] dark:bg-[#141F17] text-xs sm:text-sm text-[#1C261E] dark:text-[#F5F2EA] placeholder:text-[#8C9B90] focus:outline-none focus:border-[#244B2B] dark:focus:border-[#D4AF37] focus:ring-1 focus:ring-[#D4AF37]/50 transition-all disabled:opacity-60"
                  />
                  {inputValue.trim() && (
                    <button
                      type="button"
                      onClick={() => setInputValue('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#8C9B90] hover:text-[#1C261E] cursor-pointer"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  className="w-11 h-11 rounded-2xl bg-[#244B2B] dark:bg-[#D4AF37] text-white dark:text-[#0F1712] flex items-center justify-center hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-md flex-shrink-0 cursor-pointer"
                  title={isRu ? 'Отправить' : 'Yuborish'}
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
