import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Blendu — Design Your Own 3D Juice & Smoothie',
  description: 'Design your custom cold-pressed juice & smoothie in full 3D. Choose fresh fruits, machine extraction, watch it blend live, and get it bottled fresh to your door.',
  keywords: ['juice store', 'custom smoothie', '3D juice design', 'cold press', 'blendu', 'fresh juice delivery'],
  openGraph: {
    title: 'Blendu — 3D Custom Juice Studio',
    description: 'Design your custom juice in 3D. 100% whole fruit, cold-pressed and bottled fresh.',
    type: 'website',
  }
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#fffcf6] text-[#2b2233] antialiased">
        {children}
      </body>
    </html>
  );
}
