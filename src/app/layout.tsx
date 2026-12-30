import type { Metadata } from 'next';
import { JetBrains_Mono, Monda } from 'next/font/google';
import './globals.css';
import { cn } from '@/lib/utils';

const monda = Monda({
  subsets: ['latin'],
  variable: '--font-monda',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono-code',
});

export const metadata: Metadata = {
  title: 'Precision Laser | CAD-to-Laser Fabrication Portal',
  description:
    'Self-serve DXF job intake, DFM pre-flight, Marine LED switch panel configurator, and LightBurn-ready physical-unit SVG generator for Florida’s Space Coast.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        'h-full',
        'dark',
        'antialiased',
        'font-sans',
        monda.variable,
        jetbrainsMono.variable
      )}
    >
      <body
        suppressHydrationWarning
        className="min-h-full flex flex-col bg-background text-foreground font-sans selection:bg-primary/30 selection:text-foreground"
      >
        {children}
      </body>
    </html>
  );
}
