import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import '../desktop/thanas-theme.css';
import '../desktop/thanas-apps.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Strata Desktop',
  description: 'A browser-based desktop with ThanasOS interface and interactions.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
