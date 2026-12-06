import { MetadataRoute } from 'next';

const DISALLOW_INTERNAL = [
  '/admin',
  '/admin/*',
  '/kassa',
  '/kassa/*',
  '/monitor',
  '/monitor/*',
  '/kiosk',
  '/kiosk/*',
  '/api/*',
  '/*/order/*', // Xususiy buyurtma tokenlari
];

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mujiza777.uz';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: DISALLOW_INTERNAL,
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: DISALLOW_INTERNAL,
      },
      {
        userAgent: 'YandexBot',
        allow: '/',
        disallow: DISALLOW_INTERNAL,
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
