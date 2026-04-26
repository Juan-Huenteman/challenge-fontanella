import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ApiToaster } from '@/components/ApiToaster';
import { Shell } from '@/components/Shell';
import './globals.css';
import '@/styles/fullcalendar.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

export const metadata: Metadata = {
  title: 'Fontanella Abogados · Citas y asesoramiento',
  description:
    'Estudio jurídico con presencia nacional. Especialidades múltiples. Primera cita informativa sin cargo.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${inter.className} ${inter.variable} antialiased`}>
        <Shell>{children}</Shell>
        <ApiToaster />
      </body>
    </html>
  );
}
