'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  Calculator,
  Search,
  Plus,
  Minus,
  Trash2,
  Banknote,
  CreditCard,
  CheckCircle2,
  Printer,
  RefreshCw,
  Cake,
  Store,
  Sparkles,
  Receipt,
  X,
  Tag,
  User,
  LogOut,
} from 'lucide-react';
import {
  AdminUser,
  Branch,
  PaymentMethod,
  PosSaleResponse,
  UnitType,
} from '../../lib/api/types';
import { formatCurrency, formatQuantity } from '../../lib/format';
import { apiClient } from '../../lib/api/client';
import { LogoEmblem } from '../../components/ui/Logo';
import { ThermalReceiptModal } from '../../components/pos/ThermalReceiptModal';

type PosCategory = { id: number; nameUz: string; slug: string };

type PosProduct = {
  id: number;
  categoryId: number;
  nameUz: string;
  slug: string;
  price: number;
  oldPrice: number | null;
  weightLabel: string | null;
  imageUrl: string | null;
  isAvailable: boolean;
  posOnly?: boolean;
  unitType: UnitType;
  minQuantity: number;
  quantityStep: number;
};

type CartRow = {
  key: string;
  productId: number | null;
  name: string;
  unitPrice: number;
  unitType: UnitType;
  quantity: number;
  isCustom: boolean;
};

export default function KassaPage() {
  const router = useRouter();
  const [cashier, setCashier] = useState<AdminUser | null>(null);
  const [authChecking, setAuthChecking] = useState(true);

  const [products, setProducts] = useState<PosProduct[]>([]);
  const [categories, setCategories] = useState<PosCategory[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Vitrina filtrlari
  const [search, setSearch] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'POS_ONLY'>('ALL');

  // Joriy chek (savat)
  const [cart, setCart] = useState<CartRow[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [selectedBranchId, setSelectedBranchId] = useState<number | undefined>();
  const [discountInput, setDiscountInput] = useState<string>('');
  const [showCustomerFields, setShowCustomerFields] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Erkin narx modali
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customUnit, setCustomUnit] = useState<UnitType>('PIECE');
  const [customQty, setCustomQty] = useState('1');

  // Tayyor chek oynasi
  const [lastSale, setLastSale] = useState<PosSaleResponse | null>(null);
  const [receiptSale, setReceiptSale] = useState<PosSaleResponse | null>(null);

  useEffect(() => {
    let active = true;
    apiClient<AdminUser>('/api/admin/auth/me')
      .then((profile) => {
        if (!active) return;
        if (!profile || (profile.role !== 'CASHIER' && profile.role !== 'ADMIN')) {
          router.replace('/kassa/login');
          return;
        }
        setCashier(profile);
        setAuthChecking(false);
      })
      .catch(() => {
        if (active) router.replace('/kassa/login');
      });
    return () => {
      active = false;
    };
  }, [router]);

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    try {
      const [prodRes, catRes, branchRes] = await Promise.all([
        apiClient<PosProduct[]>('/api/admin/pos/products'),
        apiClient<PosCategory[]>('/api/admin/categories'),
        apiClient<Branch[]>('/api/public/branches').catch(() => [] as Branch[]),
      ]);
      setProducts(Array.isArray(prodRes) ? prodRes : []);
      setCategories(Array.isArray(catRes) ? catRes : []);
      const bList = Array.isArray(branchRes) ? branchRes : [];
      setBranches(bList);
      if (bList.length > 0) {
        setSelectedBranchId((prev) => prev ?? bList[0].id);
      }
    } catch (err) {
      window.alert((err as { message?: string })?.message || 'Kassa vitrinasini yuklab bo‘lmadi.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authChecking && cashier) {
      loadCatalog();
    }
  }, [authChecking, cashier, loadCatalog]);

  const handleLogout = async () => {
    try {
      await apiClient('/api/admin/auth/logout', { method: 'POST' });
    } catch {}
    router.replace('/kassa/login');
  };

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) return false;
      if (sourceFilter === 'POS_ONLY' && !p.posOnly) return false;
      if (q && !p.nameUz.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, selectedCategoryId, sourceFilter, search]);

  const handleAddProduct = (prod: PosProduct) => {
    const key = `p-${prod.id}`;
    const step = prod.unitType === 'KG' ? 0.5 : 1;
    setCart((prev) => {
      const existing = prev.find((row) => row.key === key);
      if (existing) {
        return prev.map((row) =>
          row.key === key
            ? { ...row, quantity: Number((row.quantity + step).toFixed(3)) }
            : row
        );
      }
      return [
        ...prev,
        {
          key,
          productId: prod.id,
          name: prod.nameUz,
          unitPrice: prod.price,
          unitType: prod.unitType,
          quantity: prod.unitType === 'KG' ? Math.max(0.5, prod.minQuantity || 0.5) : 1,
          isCustom: false,
        },
      ];
    });
  };

  const handleAddCustomItem = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = customName.trim();
    const priceNum = Math.round(Number(customPrice));
    const qtyNum = Number(customQty);
    if (!cleanName || !priceNum || priceNum <= 0 || !qtyNum || qtyNum <= 0) {
      window.alert('Nomi, narxi va miqdorini to‘g‘ri kiriting.');
      return;
    }
    const normalizedQty = customUnit === 'PIECE' ? Math.max(1, Math.round(qtyNum)) : Number(qtyNum.toFixed(3));
    setCart((prev) => [
      ...prev,
      {
        key: `c-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        productId: null,
        name: cleanName,
        unitPrice: priceNum,
        unitType: customUnit,
        quantity: normalizedQty,
        isCustom: true,
      },
    ]);
    setCustomName('');
    setCustomPrice('');
    setCustomUnit('PIECE');
    setCustomQty('1');
    setCustomModalOpen(false);
  };

  const updateRowQuantity = (key: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((r) => r.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((r) =>
        r.key === key
          ? {
              ...r,
              quantity: r.unitType === 'PIECE' ? Math.max(1, Math.round(nextQty)) : Math.min(100, Number(nextQty.toFixed(3))),
            }
          : r
      )
    );
  };

  const itemsTotal = useMemo(
    () => cart.reduce((sum, item) => sum + Math.round(item.unitPrice * item.quantity), 0),
    [cart]
  );
  const discountAmount = Math.max(0, Math.min(itemsTotal, Math.round(Number(discountInput) || 0)));
  const finalTotal = Math.max(0, itemsTotal - discountAmount);

  const handleCompleteSale = async () => {
    if (cart.length === 0) return;
    setIsSubmitting(true);
    try {
      const response = await apiClient<PosSaleResponse>('/api/admin/pos/sales', {
        method: 'POST',
        body: JSON.stringify({
          branchId: selectedBranchId,
          paymentMethod,
          customerName: customerName.trim() || undefined,
          customerPhone: customerPhone.trim() || undefined,
          discountAmount: discountAmount > 0 ? discountAmount : 0,
          comment: comment.trim() || undefined,
          items: cart.map((item) =>
            item.productId != null
              ? { productId: item.productId, quantity: item.quantity }
              : {
                  customName: item.name,
                  unitPrice: item.unitPrice,
                  unitType: item.unitType,
                  quantity: item.quantity,
                }
          ),
        }),
      });

      setCart([]);
      setDiscountInput('');
      setCustomerName('');
      setCustomerPhone('');
      setComment('');
      setShowCustomerFields(false);
      setLastSale(response);
      setReceiptSale(response);
    } catch (err) {
      window.alert((err as { message?: string })?.message || 'Sotuvni saqlab bo‘lmadi.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authChecking || !cashier) {
    return (
      <main className="min-h-screen bg-[#F4EFE6] grid place-items-center text-sm font-semibold text-[#244B2B]">
        Kassa sessiyasi tekshirilmoqda…
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4EFE6] flex flex-col print:block print:min-h-0 print:bg-white">
      {/* Mustaqil Kassa Top Bar (Admin paneldan butunlay ajratilgan) */}
      <header className="bg-[#244B2B] text-white px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#345B3A] shadow-sm sticky top-0 z-40 print:hidden">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 flex-shrink-0">
            <LogoEmblem size={36} />
          </div>
          <div>
            <div className="font-black text-sm sm:text-base tracking-tight text-white flex items-center gap-2">
              <span>Mo‘jiza 777 · Kassa</span>
            </div>
            <div className="text-[11px] text-[#D4AF37] font-semibold">
              Sotuvchi: {cashier.fullName} (@{cashier.username})
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastSale && (
            <button
              type="button"
              onClick={() => setReceiptSale(lastSale)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Oxirgi chek ({lastSale.orderNumber})</span>
            </button>
          )}
          <button
            type="button"
            onClick={loadCatalog}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            title="Vitrinani yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-bold cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Chiqish</span>
          </button>
        </div>
      </header>

      {/* Asosiy 2 Ustunli Sotuv Ekrani */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto p-4 sm:p-6 print:hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* CHAP TOMON: MAHSULOTLAR VITRINASI */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-3.5">
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#8C9B90] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Mahsulot nomi bo‘yicha tez qidirish..."
                  className="w-full pl-10 pr-8 py-2.5 rounded-xl border border-[#E9E5DD] text-xs sm:text-sm bg-white focus:outline-none focus:border-[#244B2B]"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8C9B90] hover:text-[#1C261E]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setCustomModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#1C261E] hover:bg-[#C69F24] font-black text-xs sm:text-sm shadow-sm transition-all cursor-pointer active:scale-95"
              >
                <Sparkles className="w-4 h-4" />
                <span>+ Erkin narx / Boshqa</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategoryId('ALL');
                  setSourceFilter('ALL');
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  selectedCategoryId === 'ALL' && sourceFilter === 'ALL'
                    ? 'bg-[#244B2B] text-white shadow-xs'
                    : 'bg-white text-[#1C261E] border border-[#E9E5DD] hover:bg-[#FBF9F4]'
                }`}
              >
                Barchasi ({products.length})
              </button>

              <button
                type="button"
                onClick={() => setSourceFilter((prev) => (prev === 'POS_ONLY' ? 'ALL' : 'POS_ONLY'))}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
                  sourceFilter === 'POS_ONLY'
                    ? 'bg-purple-700 text-white shadow-xs'
                    : 'bg-white text-purple-800 border border-purple-200 hover:bg-purple-50'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>Faqat kassa</span>
              </button>

              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    selectedCategoryId === cat.id
                      ? 'bg-[#244B2B] text-white shadow-xs'
                      : 'bg-white text-[#1C261E] border border-[#E9E5DD] hover:bg-[#FBF9F4]'
                  }`}
                >
                  {cat.nameUz}
                </button>
              ))}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl border border-[#E9E5DD] p-8 text-center space-y-3">
                <Cake className="w-10 h-10 text-[#8C9B90] mx-auto" />
                <div className="text-sm font-bold text-[#1C261E]">Mos mahsulot topilmadi</div>
                <p className="text-xs text-[#596B5E]">
                  Agar bu tovar bazada bo‘lmasa, yuqoridagi «+ Erkin narx / Boshqa» tugmasidan sotishingiz mumkin.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
                {filteredProducts.map((prod) => {
                  const inCart = cart.find((r) => r.productId === prod.id);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleAddProduct(prod)}
                      className={`text-left bg-white rounded-2xl border p-2.5 transition-all cursor-pointer active:scale-95 flex flex-col justify-between group ${
                        inCart
                          ? 'border-[#244B2B] ring-2 ring-[#244B2B]/20 shadow-sm'
                          : 'border-[#E9E5DD] hover:border-[#D4AF37] shadow-2xs'
                      }`}
                    >
                      <div>
                        <div className="relative w-full h-24 rounded-xl bg-[#F4EFE6] overflow-hidden flex items-center justify-center mb-2">
                          {prod.imageUrl ? (
                            <Image
                              src={prod.imageUrl}
                              alt={prod.nameUz}
                              fill
                              unoptimized
                              className="object-cover"
                            />
                          ) : (
                            <div className="flex flex-col items-center justify-center text-[#244B2B]/50">
                              <Cake className="w-7 h-7" />
                            </div>
                          )}
                          {prod.posOnly && (
                            <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-purple-700/90 text-white text-[9px] font-bold">
                              Kassa
                            </span>
                          )}
                          {!prod.isAvailable && (
                            <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-rose-600/90 text-white text-[9px] font-bold">
                              Saytda yo‘q
                            </span>
                          )}
                          {inCart && (
                            <span className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded-full bg-[#244B2B] text-white text-[10px] font-black shadow">
                              ×{inCart.quantity}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-[#1C261E] line-clamp-2 leading-snug">
                          {prod.nameUz}
                        </div>
                      </div>

                      <div className="pt-2 mt-1 flex items-baseline justify-between gap-1">
                        <span className="text-xs font-black text-[#244B2B]">
                          {formatCurrency(prod.price)}
                        </span>
                        <span className="text-[10px] text-[#8C9B90]">
                          /{prod.unitType === 'KG' ? 'kg' : 'dona'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* O‘NG TOMON: JORIY CHEK (SAVAT) */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-3xl border border-[#E9E5DD] shadow-sm p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E5DD]">
              <h2 className="text-base font-black text-[#1C261E] flex items-center gap-2">
                <Receipt className="w-5 h-5 text-[#D4AF37]" />
                <span>Joriy chek</span>
              </h2>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs font-bold text-[#B83A3A] hover:underline cursor-pointer"
                >
                  Tozalash
                </button>
              )}
            </div>

            {cart.length === 0 ? (
              <div className="py-10 text-center space-y-2 text-[#8C9B90]">
                <Calculator className="w-8 h-8 mx-auto opacity-50" />
                <p className="text-xs font-semibold text-[#596B5E]">Chek bo‘sh</p>
                <p className="text-[11px]">Chapdan mahsulot tanlang yoki «+ Erkin narx» bosing</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                {cart.map((row) => {
                  const step = row.unitType === 'KG' ? 0.1 : 1;
                  const lineSum = Math.round(row.unitPrice * row.quantity);
                  return (
                    <div
                      key={row.key}
                      className="p-2.5 rounded-2xl bg-[#FBF9F4] border border-[#E9E5DD] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#1C261E] flex items-center gap-1.5">
                            <span className="truncate">{row.name}</span>
                            {row.isCustom && (
                              <span className="px-1.5 py-0.2 rounded bg-[#D4AF37]/25 text-[#7A5912] text-[9px] font-black flex-shrink-0">
                                Erkin
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#596B5E]">
                            {formatCurrency(row.unitPrice)} × {formatQuantity(row.quantity, row.unitType, 'uz')}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => updateRowQuantity(row.key, 0)}
                          className="p-1 text-[#8C9B90] hover:text-[#B83A3A] cursor-pointer"
                          title="O‘chirish"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 bg-white rounded-xl border border-[#E9E5DD] p-0.5">
                          <button
                            type="button"
                            onClick={() => updateRowQuantity(row.key, row.quantity - step)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F4EFE6] text-[#1C261E] cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            step={row.unitType === 'KG' ? '0.05' : '1'}
                            min={row.unitType === 'KG' ? '0.05' : '1'}
                            value={row.quantity}
                            onChange={(e) => updateRowQuantity(row.key, Number(e.target.value) || 0)}
                            className="w-14 text-center text-xs font-mono font-bold text-[#1C261E] outline-none bg-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => updateRowQuantity(row.key, row.quantity + step)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-[#F4EFE6] text-[#1C261E] cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="text-xs font-black text-[#244B2B]">
                          {formatCurrency(lineSum)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2.5 pt-2 border-t border-[#E9E5DD]">
              {branches.length > 1 && (
                <div>
                  <label className="block text-[11px] font-bold text-[#596B5E] mb-1">Filial</label>
                  <select
                    value={selectedBranchId ?? ''}
                    onChange={(e) => setSelectedBranchId(Number(e.target.value) || undefined)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs font-bold bg-[#FBF9F4] text-[#1C261E] outline-none"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div className="relative">
                  <Tag className="w-3.5 h-3.5 text-[#8C9B90] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                    placeholder="Chegirma (so'm)"
                    className="w-full pl-8 pr-2.5 py-2 rounded-xl border border-[#E9E5DD] text-xs bg-[#FBF9F4] focus:outline-none focus:border-[#244B2B]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setShowCustomerFields((p) => !p)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs font-bold text-[#596B5E] hover:bg-[#F4EFE6] cursor-pointer"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>{showCustomerFields ? 'Mijozni yashirish' : '+ Mijoz (ixtiyoriy)'}</span>
                </button>
              </div>

              {showCustomerFields && (
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Mijoz ismi"
                    className="px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs bg-white focus:outline-none focus:border-[#244B2B]"
                  />
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+998 ..."
                    className="px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs bg-white focus:outline-none focus:border-[#244B2B]"
                  />
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Qisqa izoh (ixtiyoriy)"
                    className="col-span-2 px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs bg-white focus:outline-none focus:border-[#244B2B]"
                  />
                </div>
              )}
            </div>

            <div className="space-y-3 pt-2 border-t border-[#E9E5DD]">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    paymentMethod === 'CASH'
                      ? 'bg-emerald-700 text-white border-emerald-700 shadow-xs'
                      : 'bg-[#FBF9F4] text-[#1C261E] border-[#E9E5DD] hover:border-[#244B2B]'
                  }`}
                >
                  <Banknote className="w-4 h-4" />
                  <span>Naqd</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CARD')}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    paymentMethod === 'CARD'
                      ? 'bg-[#244B2B] text-white border-[#244B2B] shadow-xs'
                      : 'bg-[#FBF9F4] text-[#1C261E] border-[#E9E5DD] hover:border-[#244B2B]'
                  }`}
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Karta / Terminal</span>
                </button>
              </div>

              <div className="space-y-1 text-xs">
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#596B5E]">
                    <span>Mahsulotlar:</span>
                    <span>{formatCurrency(itemsTotal)}</span>
                  </div>
                )}
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#B83A3A] font-semibold">
                    <span>Chegirma:</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline text-base font-black text-[#1C261E]">
                  <span>Jami:</span>
                  <span className="text-lg text-[#244B2B]">{formatCurrency(finalTotal)}</span>
                </div>
              </div>

              <button
                type="button"
                disabled={cart.length === 0 || isSubmitting}
                onClick={handleCompleteSale}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#244B2B] hover:bg-[#1A3720] text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed active:scale-98"
              >
                <CheckCircle2 className="w-5 h-5 text-[#D4AF37]" />
                <span>{isSubmitting ? 'Saqlanmoqda...' : `Sotildi — ${formatCurrency(finalTotal)}`}</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Erkin Narx / Boshqa Tovar Modali */}
      {customModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:hidden">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-[#E9E5DD] space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E9E5DD]">
              <h3 className="text-lg font-black text-[#1C261E] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                <span>Erkin narxli mahsulot</span>
              </h3>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="p-1.5 rounded-full text-[#596B5E] hover:bg-[#F4EFE6]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomItem} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[#1C261E] mb-1">Nomi *</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Masalan: Shamcha, Maxsus quti, Choy..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9E5DD] text-xs sm:text-sm focus:outline-none focus:border-[#244B2B]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {['Maxsus qadoq / quti', 'Shamcha va bezak', 'Choy / Qahva', 'Boshqa shirinlik'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomName(preset)}
                      className="px-2 py-1 rounded-lg bg-[#FBF9F4] border border-[#E9E5DD] text-[11px] font-semibold text-[#596B5E] hover:border-[#244B2B] cursor-pointer"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1C261E] mb-1">1 dona / 1 kg narxi (so‘m) *</label>
                <input
                  type="number"
                  required
                  min={500}
                  step={500}
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="Masalan: 15000"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E9E5DD] text-xs sm:text-sm font-mono font-bold focus:outline-none focus:border-[#244B2B]"
                />
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {[5000, 10000, 20000, 50000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCustomPrice(String(amt))}
                      className="px-2.5 py-1 rounded-lg bg-[#FBF9F4] border border-[#E9E5DD] text-[11px] font-bold text-[#244B2B] hover:border-[#244B2B] cursor-pointer"
                    >
                      {formatCurrency(amt)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#1C261E] mb-1">Birlik</label>
                  <select
                    value={customUnit}
                    onChange={(e) => setCustomUnit(e.target.value as UnitType)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E9E5DD] text-xs bg-white focus:outline-none focus:border-[#244B2B]"
                  >
                    <option value="PIECE">Dona</option>
                    <option value="KG">Kilogramm</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#1C261E] mb-1">Miqdor</label>
                  <input
                    type="number"
                    required
                    min={customUnit === 'KG' ? 0.05 : 1}
                    step={customUnit === 'KG' ? 0.05 : 1}
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#E9E5DD] text-xs font-mono font-bold focus:outline-none focus:border-[#244B2B]"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCustomModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-[#E9E5DD] text-xs font-bold text-[#1C261E] hover:bg-[#F4EFE6] cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#244B2B] text-white text-xs font-bold hover:bg-[#1A3720] cursor-pointer"
                >
                  Chekka qo‘shish
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sotuv Cheki & Chop Etish Modali */}
      <ThermalReceiptModal
        sale={receiptSale}
        onClose={() => setReceiptSale(null)}
        printLabel="Chek chiqarish"
      />
    </div>
  );
}
