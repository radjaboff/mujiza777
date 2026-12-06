'use client';

import React, { useMemo } from 'react';
import { generateQrMatrix } from '../../lib/qr';

interface QrCodeProps {
  value: string;
  size?: number;
  className?: string;
  label?: string;
}

/**
 * In-Store Kiosk Pure-SVG QR Code Renderer (ISO/IEC 18004)
 * 100% oflayn va CSP-xavfsiz: tashqi API kutmasdan har bir mahsulot uchun
 * kamera skanerlay oladigan haqiqiy QR-kodni chizib beradi.
 */
export function QrCodeSvg({
  value,
  size = 140,
  className = '',
  label,
}: QrCodeProps) {
  const matrix = useMemo(() => generateQrMatrix(value), [value]);
  const gridSize = matrix.length;
  const quietZone = 2; // Skaner uchun toza oq hoshiya
  const totalUnits = gridSize + quietZone * 2;

  return (
    <div
      className={`flex flex-col items-center justify-center p-2.5 rounded-2xl bg-white text-black shadow-lg border border-[#D4AF37]/30 flex-shrink-0 ${className}`}
    >
      <div
        className="relative flex items-center justify-center overflow-hidden rounded-xl bg-white"
        style={{ width: size, height: size }}
      >
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${totalUnits} ${totalUnits}`}
          shapeRendering="crispEdges"
          className="w-full h-full"
          role="img"
          aria-label={label || `QR kod: ${value}`}
        >
          <rect width={totalUnits} height={totalUnits} fill="#FFFFFF" />
          {matrix.map((row, r) =>
            row.map((active, c) =>
              active ? (
                <rect
                  key={`${r}-${c}`}
                  x={c + quietZone}
                  y={r + quietZone}
                  width={1.02}
                  height={1.02}
                  fill="#122416"
                />
              ) : null
            )
          )}
        </svg>
      </div>

      {label && (
        <span className="mt-1.5 text-[10px] font-bold text-center text-[#1C261E] tracking-wide uppercase">
          {label}
        </span>
      )}
    </div>
  );
}

export default QrCodeSvg;
