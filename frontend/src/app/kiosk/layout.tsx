import React from 'react';
import type { Metadata } from 'next';
import Providers from '../../components/providers/Providers';

export const metadata: Metadata = {
  title: 'Do‘kon vitrinasi (Kiosk) | Mo‘jiza 777',
  description: 'Mo‘jiza 777 qandolatchilik do‘koni uchun sensorli monitor vitrinasi va interaktiv katalog.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function KioskLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      {/* Tungi / Kunduzgi mavzuni dastlabki miltillashsiz yuklash (Web-sayt bilan bir xil) */}
      <script
        dangerouslySetInnerHTML={{
          __html: `
            (function() {
              try {
                var saved = localStorage.getItem('mujiza_theme');
                var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (saved === 'dark' || (!saved && prefersDark)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            })();
          `,
        }}
      />
      <div className="min-h-screen bg-[#FBF9F4] dark:bg-[#0F1712] text-[#1C261E] dark:text-[#F5F2EA] overflow-x-hidden select-none transition-colors duration-300">
        {children}
      </div>
    </Providers>
  );
}
