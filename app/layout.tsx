import type { Metadata } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const serif = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif',
});

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'Arcoíris del Lago | Cabañas, Pasadía y Restaurante en La Cocha',
  description:
    'Emprendimiento familiar desde 2008 en Santa Clara, El Encano, Nariño. Vista a la Laguna de La Cocha, cabañas, Plan Pasadía y Restaurante Arcoíris.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${serif.variable} ${sans.variable}`}>
      <body className="font-sans bg-[#F0F8FF] text-slate-900 antialiased selection:bg-sky-700 selection:text-white">
        {children}
      </body>
    </html>
  );
}