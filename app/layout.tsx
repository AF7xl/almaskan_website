import type { Metadata } from 'next';
import { Cormorant_Garamond, Jost, Cairo, Amiri } from 'next/font/google';
import './globals.css';

// Display serif + clean sans for English; Amiri + Cairo for Arabic.
const display = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-display', display: 'swap' });
const sans = Jost({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const arSans = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-ar', display: 'swap' });
const arDisplay = Amiri({ subsets: ['arabic', 'latin'], weight: ['400', '700'], variable: '--font-ar-display', display: 'swap' });

export const metadata: Metadata = { metadataBase: new URL('https://almaskandecor.ae'), title: 'Al Maskan | Gypsum Ceiling Works in Sharjah & UAE', description: 'Al Maskan Plaster & Tiles Cont L.L.C.SP — gypsum works for luxury villas, offices and commercial spaces across the UAE. Established 2006.', alternates: {canonical:'/'}, robots:{index:false,follow:false} };

export default function Layout({children}:{children:React.ReactNode}) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${sans.variable} ${arSans.variable} ${arDisplay.variable}`}>{children}</body>
    </html>
  );
}
