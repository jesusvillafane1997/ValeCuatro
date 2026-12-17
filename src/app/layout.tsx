import type { Metadata, Viewport } from 'next';
import { Fraunces, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#0E3324',
};

export const metadata: Metadata = {
  title: 'Vale Cuatro — Truco Cordobés Online',
  description:
    'Jugá al Truco Argentino desde el celular. Mesas 1v1, 2v2, salas privadas y pozos en ARS.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Vale Cuatro',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es-AR" className={`${fraunces.variable} ${plusJakarta.variable}`}>
      <body className="min-h-[100dvh] bg-[#0E3324] text-white font-sans antialiased selection:bg-[#D9B35F]/30">
        {children}
      </body>
    </html>
  );
}
