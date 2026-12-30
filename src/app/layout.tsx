import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Strata Desktop',
  description: 'A browser-based desktop.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
