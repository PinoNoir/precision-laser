import type { Metadata } from 'next';
import { Geist, Geist_Mono, Public_Sans, Instrument_Sans } from 'next/font/google';
import './globals.css';
import { cn } from "@/lib/utils";

const instrumentSansHeading = Instrument_Sans({subsets:['latin'],variable:'--font-heading'});

const publicSans = Public_Sans({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'Precision Laser | Space Coast CAD-to-Laser Fabrication Portal',
  description:
    'Self-serve DXF job intake, DFM pre-flight, Marine LED switch panel configurator, and LightBurn-ready physical-unit SVG generator for Florida’s Space Coast.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("h-full", "dark", "antialiased", geistSans.variable, geistMono.variable, "font-sans", publicSans.variable, instrumentSansHeading.variable)}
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
