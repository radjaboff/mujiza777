import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mo‘jiza 777 — Qandolat Uyi',
    short_name: 'Mo‘jiza 777',
    description: 'Qarshi shahridagi eng sara tortlar va shirinliklar qandolat uyi',
    start_url: '/',
    display: 'standalone',
    background_color: '#FFFDF7',
    theme_color: '#2D4610',
    icons: [
      {
        src: '/favicon.png',
        sizes: '96x96',
        type: 'image/png',
      },
      {
        src: '/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        src: '/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
      },
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
