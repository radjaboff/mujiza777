'use client';

import React from 'react';
import { Printer } from 'lucide-react';
import { PosSaleResponse } from '../../lib/api/types';
import { formatCurrency, formatQuantity } from '../../lib/format';

export const THERMAL_PRINT_CSS = `
  @media print {
    @page {
      size: 80mm auto;
      margin: 0;
    }
    html, body {
      width: 80mm !important;
      max-width: 80mm !important;
      min-height: 0 !important;
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #000000 !important;
      overflow: visible !important;
    }
  }
`;

interface ThermalReceiptModalProps {
  sale: PosSaleResponse | null;
  onClose: () => void;
  printLabel?: string;
}

/**
 * 80mm termal printer va A4 PDF uchun moslashtirilgan sotuv cheki modali.
 */
export function ThermalReceiptModal({
  sale,
  onClose,
  printLabel = 'Chek chiqarish',
}: ThermalReceiptModalProps) {
  if (!sale) return null;

  return (
    <>
      <style>{THERMAL_PRINT_CSS}</style>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 print:static print:block print:bg-transparent print:p-0">
        <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#E9E5DD] space-y-4 print:shadow-none print:border-0 print:rounded-none print:max-w-none print:w-[80mm] print:px-[4mm] print:py-[3mm] print:space-y-2.5 print:text-black">
          <div className="text-center border-b border-dashed border-[#C4BCB0] print:border-black pb-3 print:pb-2 space-y-1">
            <div className="text-lg font-black text-[#1C261E] print:text-black tracking-tight">
              MO‘JIZA 777
            </div>
            <div className="text-[11px] text-[#596B5E] print:text-black">
              {sale.branchName || 'Do‘kon kassasi'} • Chek {sale.orderNumber}
            </div>
            <div className="text-[11px] text-[#8C9B90] print:text-black">
              {new Date(sale.createdAt).toLocaleString('uz-UZ')}
            </div>
          </div>

          <div className="space-y-2 print:space-y-1.5 text-xs">
            {sale.items.map((item, idx) => (
              <div key={idx} className="flex justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-[#1C261E] print:text-black">{item.name}</div>
                  <div className="text-[11px] text-[#596B5E] print:text-black">
                    {formatQuantity(item.quantity, item.unitType, 'uz')} × {formatCurrency(item.unitPrice)}
                  </div>
                </div>
                <div className="font-bold text-[#1C261E] print:text-black flex-shrink-0">
                  {formatCurrency(item.lineTotal)}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-dashed border-[#C4BCB0] print:border-black pt-3 print:pt-2 space-y-1 text-xs">
            {sale.discountAmount > 0 && (
              <div className="flex justify-between text-[#596B5E] print:text-black">
                <span>Chegirma:</span>
                <span>-{formatCurrency(sale.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-black text-[#1C261E] print:text-black">
              <span>JAMI:</span>
              <span>{formatCurrency(sale.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-[#596B5E] print:text-black">
              <span>To‘lov:</span>
              <span>{sale.paymentMethod === 'CASH' ? 'Naqd pul' : 'Karta / Terminal'}</span>
            </div>
            {sale.cashierUsername && (
              <div className="flex justify-between text-[11px] text-[#8C9B90] print:text-black">
                <span>Kassir:</span>
                <span>{sale.cashierUsername}</span>
              </div>
            )}
          </div>

          <div className="text-center text-[11px] text-[#596B5E] print:text-black pt-1">
            Xaridingiz uchun rahmat!
          </div>

          <div className="flex gap-2.5 pt-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 py-2.5 rounded-xl bg-[#244B2B] text-white text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-[#1A3720] cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{printLabel}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 rounded-xl border border-[#E9E5DD] text-xs font-bold text-[#1C261E] hover:bg-[#F4EFE6] cursor-pointer"
            >
              Yopish
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
