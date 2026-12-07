import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { metadataBase: new URL('https://almaskandecor.ae'), title: 'Al Maskan | Gypsum Ceiling Works in Sharjah & UAE', description: 'Al Maskan Plaster & Tiles Cont L.L.C.SP — gypsum works for luxury villas, offices and commercial spaces across the UAE. Established 2006.', alternates: {canonical:'/'}, robots:{index:false,follow:false} };
export default function Layout({children}:{children:React.ReactNode}) {return <html lang="en"><body>{children}</body></html>}
