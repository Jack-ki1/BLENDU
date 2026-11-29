'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu as MenuIcon, X } from 'lucide-react';

interface NavbarProps {
  transparent?: boolean;
}

export default function Navbar({ transparent = false }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/studio', label: 'Build Juice' },
    { href: '/menu', label: 'Menu' },
    { href: '/track', label: 'Track Order' }
  ];

  return (
    <header className={`w-full z-50 transition-colors duration-300 ${transparent ? 'absolute top-0 left-0 bg-transparent text-white' : 'sticky top-0 bg-[#fffcf6]/90 backdrop-blur-md border-b border-[#2b2233]/10 text-[#2b2233]'}`}>
      <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2 group">
          <span className="font-display font-extrabold text-3xl md:text-4xl tracking-tight transition-transform duration-300 group-hover:scale-105">
            Blendu
          </span>
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff4e74] inline-block animate-pulse"></span>
        </Link>

        {/* Desktop Navigation Links with Frosted Glass Look */}
        <nav className="hidden md:flex items-center gap-2 bg-white/20 backdrop-blur-md px-6 py-2 rounded-full border border-white/30 shadow-lg font-semibold text-sm">
          {navLinks.map((link) => {
            const isActive = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative px-4 py-1.5 rounded-full transition-all duration-300 ${
                  isActive
                    ? 'bg-white/80 text-[#2b2233] font-bold shadow-sm'
                    : 'opacity-85 hover:opacity-100 hover:bg-white/30 hover:text-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Action Button */}
        <div className="hidden md:flex items-center gap-4">
          <Link
            href="/studio"
            className="bg-[#ff4e74] hover:bg-[#e03a60] text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-lg shadow-[#ff4e74]/25 hover:shadow-[#ff4e74]/40 transition-all duration-200 hover:scale-105"
          >
            <span>Build Juice</span>
          </Link>
        </div>

        {/* Mobile Menu Hamburger */}
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden p-2 rounded-xl focus:outline-none"
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="w-7 h-7" /> : <MenuIcon className="w-7 h-7" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#fffcf6] text-[#2b2233] border-b border-[#2b2233]/10 px-6 py-6 shadow-2xl">
          <nav className="flex flex-col gap-4 font-semibold text-base">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center justify-between py-2 border-b border-gray-100 ${
                  pathname === link.href ? 'text-[#ff4e74]' : 'text-[#2b2233]'
                }`}
              >
                <span>{link.label}</span>
              </Link>
            ))}
            <Link
              href="/studio"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-3 flex items-center justify-center bg-[#ff4e74] text-white py-3 rounded-full font-bold shadow-md"
            >
              <span>Build Juice</span>
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
