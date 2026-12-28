import type { Metadata } from 'next';
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Ledger — Invoice & Payment Tracker',
  description:
    'Local-first invoice and payment tracker for independent freelancers, consultants, and small studios worldwide.',
  openGraph: {
    title: 'Ledger — Invoice & Payment Tracker',
    description:
      'Local-first invoice and payment tracker for independent freelancers, consultants, and small studios worldwide.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ledger — Invoice & Payment Tracker',
    description:
      'Local-first invoice and payment tracker for independent freelancers, consultants, and small studios worldwide.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="min-h-screen bg-[#F3F3EF] text-[#18181B] antialiased dark:bg-[#111110] dark:text-[#F2F2EE]"
        suppressHydrationWarning
      >
        {children}
      </body>
    </html>
  );
}
