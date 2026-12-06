'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Wallet,
  Banknote,
  CreditCard,
  Receipt,
  Download,
  RefreshCw,
  Search,
  Printer,
  Users,
  Store,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { PaymentMethod, PosReportResponse, PosSaleResponse } from '../../../lib/api/types';
import { formatCurrency, formatQuantity } from '../../../lib/format';
import { apiClient } from '../../../lib/api/client';
import { ThermalReceiptModal } from '../../../components/pos/ThermalReceiptModal';

function formatLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function AdminKassaReportPage() {
  const [preset, setPreset] = useState<'today' | 'yesterday' | '7days' | '30days' | 'custom'>('today');
  const [customFrom, setCustomFrom] = useState(formatLocalIso(new Date()));
  const [customTo, setCustomTo] = useState(formatLocalIso(new Date()));
  const [report, setReport] = useState<PosReportResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);

  // Jadval filtrlari
  const [search, setSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'ALL' | PaymentMethod>('ALL');
  const [cashierFilter, setCashierFilter] = useState<string>('ALL');
  const [receiptSale, setReceiptSale] = useState<PosSaleResponse | null>(null);

  const getRange = useCallback(() => {
    const today = new Date();
    if (preset === 'today') {
      const s = formatLocalIso(today);
      return { from: s, to: s };
    }
    if (preset === 'yesterday') {
      const y = new Date(today);
      y.setDate(y.getDate() - 1);
      const s = formatLocalIso(y);
      return { from: s, to: s };
    }
    if (preset === '7days') {
      const f = new Date(today);
      f.setDate(f.getDate() - 6);
      return { from: formatLocalIso(f), to: formatLocalIso(today) };
    }
    if (preset === '30days') {
      const f = new Date(today);
      f.setDate(f.getDate() - 29);
      return { from: formatLocalIso(f), to: formatLocalIso(today) };
    }
    return {
      from: customFrom || formatLocalIso(today),
      to: customTo || formatLocalIso(today),
    };
  }, [preset, customFrom, customTo]);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    const { from, to } = getRange();
    try {
      const data = await apiClient<PosReportResponse>('/api/admin/pos/report', {
        params: { from, to },
      });
      setReport(data || null);
    } catch (err) {
      setReport(null);
      window.alert((err as { message?: string })?.message || 'Kassa hisobotini yuklab bo‘lmadi.');
    } finally {
      setIsLoading(false);
    }
  }, [getRange]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleExportExcel = async () => {
    const { from, to } = getRange();
    setIsExporting(true);
    try {
      const params = new URLSearchParams({
        orderSource: 'POS',
        dateFrom: from,
        dateTo: to,
      });
      const res = await fetch(`/api/admin/orders/export?${params.toString()}`, {
        credentials: 'include',
      });
      if (!res.ok) throw new Error('Eksport xatosi');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `kassa-hisoboti-${from}-${to}.xlsx`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch {
      window.alert('Excel faylini yuklab bo‘lmadi.');
    } finally {
      setIsExporting(false);
    }
  };

  const filteredSales = useMemo(() => {
    if (!report) return [];
    const q = search.trim().toLowerCase();
    return report.sales.filter((sale) => {
      if (paymentFilter !== 'ALL' && sale.paymentMethod !== paymentFilter) return false;
      if (cashierFilter !== 'ALL' && (sale.cashierUsername || "Noma'lum") !== cashierFilter) return false;
      if (!q) return true;
      const inOrder = sale.orderNumber.toLowerCase().includes(q);
      const inCustomer = sale.customerName.toLowerCase().includes(q);
      const inCashier = (sale.cashierUsername || '').toLowerCase().includes(q);
      const inItems = sale.items.some((i) => i.name.toLowerCase().includes(q));
      return inOrder || inCustomer || inCashier || inItems;
    });
  }, [report, search, paymentFilter, cashierFilter]);

  const cashShare = report && report.posTotalAmount > 0
    ? Math.round((report.posCashAmount * 100) / report.posTotalAmount)
    : 0;
  const cardShare = report && report.posTotalAmount > 0 ? 100 - cashShare : 0;

  return (
    <div className="space-y-6">
      {/* 1. Sarlavha va Davr Tanlovi */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#E9E5DD] print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#1C261E] tracking-tight flex items-center gap-2.5">
            <Wallet className="w-7 h-7 text-[#244B2B]" />
            <span>Kassa Hisoboti</span>
          </h1>
          <p className="text-xs sm:text-sm text-[#596B5E] mt-0.5">
            Do‘kon kassasidagi barcha sotuvlar, naqd/terminal taqsimoti, kassirlar kesimi va cheklar jurnali
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-[#E9E5DD]">
            {[
              { id: 'today', label: 'Bugun' },
              { id: 'yesterday', label: 'Kecha' },
              { id: '7days', label: '7 kun' },
              { id: '30days', label: '30 kun' },
              { id: 'custom', label: 'Oraliq' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setPreset(item.id as typeof preset)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  preset === item.id
                    ? 'bg-[#244B2B] text-white shadow-2xs'
                    : 'text-[#596B5E] hover:text-[#1C261E]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'custom' && (
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-xl border border-[#E9E5DD] text-xs font-bold text-[#1C261E]">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="bg-transparent outline-none"
              />
              <span className="text-[#8C9B90]">–</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="bg-transparent outline-none"
              />
            </div>
          )}

          <button
            type="button"
            onClick={handleExportExcel}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Yuklanmoqda...' : 'Excel (.xlsx)'}</span>
          </button>

          <button
            type="button"
            onClick={fetchReport}
            className="p-2.5 rounded-xl bg-white border border-[#E9E5DD] text-[#244B2B] hover:bg-[#F4EFE6] cursor-pointer"
            title="Yangilash"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* 2. Faqat Kassa KPI Kartochkalari */}
      {report && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 print:hidden">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E9E5DD] shadow-xs">
            <div className="text-[11px] font-bold text-[#596B5E] uppercase tracking-wider flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#244B2B]" />
              <span>Kassa tushumi</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#244B2B] mt-1.5">
              {formatCurrency(report.posTotalAmount)}
            </div>
            <div className="text-[11px] text-[#8C9B90] mt-1">
              {report.posCount} ta chek • O‘rtacha: {formatCurrency(report.averageCheck)}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E9E5DD] shadow-xs">
            <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1.5">
              <Banknote className="w-3.5 h-3.5" />
              <span>Naqd pul</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#1C261E] mt-1.5">
              {formatCurrency(report.posCashAmount)}
            </div>
            <div className="text-[11px] text-[#8C9B90] mt-1">Ulushi: {cashShare}%</div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E9E5DD] shadow-xs">
            <div className="text-[11px] font-bold text-[#AA820A] uppercase tracking-wider flex items-center gap-1.5">
              <CreditCard className="w-3.5 h-3.5" />
              <span>Terminal / Karta</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#1C261E] mt-1.5">
              {formatCurrency(report.posCardAmount)}
            </div>
            <div className="text-[11px] text-[#8C9B90] mt-1">Ulushi: {cardShare}%</div>
          </div>

          <div className="bg-[#FDFBF7] rounded-2xl p-4 sm:p-5 border border-[#DFC17B]/70 shadow-xs">
            <div className="text-[11px] font-bold text-[#7A5912] uppercase tracking-wider flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5" />
              <span>Chegirmalar</span>
            </div>
            <div className="text-xl sm:text-2xl font-black text-[#1C261E] mt-1.5">
              {formatCurrency(report.posDiscountTotal)}
            </div>
            <div className="text-[11px] text-[#596B5E] mt-1">
              Davr: {report.from} → {report.to}
            </div>
          </div>
        </div>
      )}

      {/* 3. Kassirlar va Filiallar Kesimi */}
      {report && (report.cashiers.length > 0 || report.branches.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:hidden">
          {/* Kassirlar bo'yicha */}
          <div className="bg-white rounded-3xl border border-[#E9E5DD] p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-black text-[#1C261E] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#244B2B]" />
              <span>Kassirlar kesimi</span>
            </h2>
            <div className="divide-y divide-[#E9E5DD]">
              {report.cashiers.map((c) => (
                <div key={c.cashierUsername} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[#1C261E]">{c.cashierUsername}</div>
                    <div className="text-[11px] text-[#8C9B90]">
                      {c.count} ta chek • Naqd: {formatCurrency(c.cashAmount)} • Karta: {formatCurrency(c.cardAmount)}
                    </div>
                  </div>
                  <div className="font-black text-[#244B2B]">{formatCurrency(c.totalAmount)}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Filiallar bo'yicha */}
          <div className="bg-white rounded-3xl border border-[#E9E5DD] p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-black text-[#1C261E] flex items-center gap-2">
              <Store className="w-4 h-4 text-[#D4AF37]" />
              <span>Filiallar kesimi</span>
            </h2>
            <div className="divide-y divide-[#E9E5DD]">
              {report.branches.map((b) => (
                <div key={b.branchName} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-bold text-[#1C261E]">{b.branchName}</div>
                    <div className="text-[11px] text-[#8C9B90]">
                      {b.count} ta chek • Naqd: {formatCurrency(b.cashAmount)} • Karta: {formatCurrency(b.cardAmount)}
                    </div>
                  </div>
                  <div className="font-black text-[#244B2B]">{formatCurrency(b.totalAmount)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Kassa Cheklari Jurnali */}
      <div className="bg-white rounded-3xl border border-[#E9E5DD] shadow-xs overflow-hidden print:hidden">
        <div className="p-4 sm:p-5 border-b border-[#E9E5DD] flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-black text-[#1C261E] flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#244B2B]" />
            <span>Kassa cheklari ({filteredSales.length})</span>
          </h2>

          <div className="flex flex-wrap items-center gap-2 flex-1 justify-end">
            <div className="relative min-w-[200px] max-w-xs flex-1">
              <Search className="w-3.5 h-3.5 text-[#8C9B90] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Chek №, mahsulot, kassir..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E9E5DD] text-xs bg-[#FBF9F4] focus:outline-none focus:border-[#244B2B]"
              />
            </div>

            <div className="flex items-center gap-1 bg-[#FBF9F4] p-1 rounded-xl border border-[#E9E5DD]">
              {[
                { id: 'ALL', label: 'Barchasi' },
                { id: 'CASH', label: 'Naqd' },
                { id: 'CARD', label: 'Karta' },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPaymentFilter(p.id as typeof paymentFilter)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                    paymentFilter === p.id
                      ? 'bg-[#244B2B] text-white'
                      : 'text-[#596B5E] hover:text-[#1C261E]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {report && report.cashiers.length > 1 && (
              <select
                value={cashierFilter}
                onChange={(e) => setCashierFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E9E5DD] text-xs font-bold bg-[#FBF9F4] text-[#1C261E] outline-none"
              >
                <option value="ALL">Barcha kassirlar</option>
                {report.cashiers.map((c) => (
                  <option key={c.cashierUsername} value={c.cashierUsername}>
                    {c.cashierUsername}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {filteredSales.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#596B5E]">
            Tanlangan davr va filtrlar bo‘yicha kassa cheklari topilmadi.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FBF9F4] text-[#596B5E] text-[11px] uppercase tracking-wider border-b border-[#E9E5DD]">
                <tr>
                  <th className="py-3.5 px-5">Chek / Vaqt</th>
                  <th className="py-3.5 px-4">Kassir / Filial</th>
                  <th className="py-3.5 px-4">Sotilgan mahsulotlar</th>
                  <th className="py-3.5 px-4">To‘lov</th>
                  <th className="py-3.5 px-4 text-right">Summa</th>
                  <th className="py-3.5 px-5 text-right">Chek</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E9E5DD]">
                {filteredSales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-[#FBF9F4]/60 transition-colors">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-black text-[#1C261E]">{sale.orderNumber}</div>
                      <div className="text-[11px] text-[#8C9B90]">
                        {new Date(sale.createdAt).toLocaleString('uz-UZ', {
                          day: '2-digit',
                          month: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-[#1C261E]">{sale.cashierUsername || '—'}</div>
                      <div className="text-[11px] text-[#8C9B90]">{sale.branchName || 'Asosiy'}</div>
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="text-[#1C261E] line-clamp-2">
                        {sale.items
                          .map((i) => `${i.name} × ${formatQuantity(i.quantity, i.unitType, 'uz')}`)
                          .join(', ')}
                      </div>
                      {sale.discountAmount > 0 && (
                        <div className="text-[11px] text-[#B83A3A] font-semibold">
                          Chegirma: -{formatCurrency(sale.discountAmount)}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          sale.paymentMethod === 'CASH'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-[#AA820A]'
                        }`}
                      >
                        {sale.paymentMethod === 'CASH' ? 'Naqd' : 'Karta'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-black text-[#244B2B] whitespace-nowrap">
                      {formatCurrency(sale.totalAmount)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setReceiptSale(sale)}
                        className="px-3 py-1.5 rounded-xl bg-[#FBF9F4] border border-[#E9E5DD] text-xs font-bold text-[#1C261E] hover:bg-[#F4EFE6] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Ko‘rish</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Chekni Qayta Ko'rish / Chop Etish Modali */}
      <ThermalReceiptModal
        sale={receiptSale}
        onClose={() => setReceiptSale(null)}
        printLabel="Chop etish"
      />
    </div>
  );
}
