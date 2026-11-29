'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import HeroSlider from '@/components/HeroSlider';
import { CATALOG } from '@/lib/catalog';
import { ArrowRight, Zap, ShieldCheck, Clock } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      {/* Dynamic Navbar */}
      <Navbar transparent={true} />

      {/* Main Editorial Hero Slider */}
      <HeroSlider />

      {/* Value Pillars Section */}
      <section className="py-20 px-6 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
            The Blendu Philosophy
          </span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#2b2233]">
            Uncompromising Freshness, Made In Front of Your Eyes
          </h2>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Every bottle is customized by you in our kitchen studio, cold-pressed to order with zero pasteurization, zero added sugar, and zero preservatives.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#ff4e74]/10 text-[#ff4e74] flex items-center justify-center font-bold">
              <Zap className="w-6 h-6" />
            </div>
            <h3 className="font-display font-extrabold text-xl">5 Specialized Machines</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              From commercial 38,000 RPM vortex emulsification to 45 RPM slow masticating cold-press augers, choose the exact extraction that preserves living enzymes.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#9ccc4a]/15 text-[#6c9927] flex items-center justify-center font-bold">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-display font-extrabold text-xl">100% Real Sourced Fruit</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Alphonso mangoes, Bing cherries, Ruby watermelons, and wild berries sourced fresh daily. No purees, syrups, or concentrates.
            </p>
          </div>

          <div className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#f7d54a]/25 text-[#9e7c10] flex items-center justify-center font-bold">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-display font-extrabold text-xl">Cold-Chain Delivery</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              Bottled cold in recyclable glass, labeled with your custom creation name, and delivered within your selected 2-hour window.
            </p>
          </div>
        </div>
      </section>

      {/* Signature Chef Blends Showcase */}
      <section className="py-16 bg-[#f9f5ed] border-y border-[#ecdcc7]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
                Chef&apos;s Reserve
              </span>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl text-[#2b2233] mt-1">
                Curated Menu
              </h2>
            </div>
            <Link
              href="/menu"
              className="mt-4 md:mt-0 inline-flex items-center gap-1.5 font-bold text-sm text-[#ff4e74] hover:text-[#e03a60]"
            >
              <span>Explore Menu</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {CATALOG.signatureRecipes.slice(0, 4).map((recipe) => (
              <div
                key={recipe.id}
                className="bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div
                    className="relative w-full h-48 rounded-2xl flex items-center justify-center mb-5 overflow-hidden transition-colors"
                    style={{ backgroundColor: recipe.bgHex }}
                  >
                    <Image
                      src={recipe.bottlePhoto}
                      alt={recipe.name}
                      width={140}
                      height={200}
                      className="object-contain drop-shadow-lg group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-3 right-3 text-[10px] font-bold px-2 py-1 bg-white/90 rounded-full text-[#2b2233]">
                      ≈ {recipe.kcal} kcal
                    </span>
                  </div>

                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#ff4e74]">
                    {recipe.tagline}
                  </span>
                  <h3 className="font-display font-bold text-xl text-[#2b2233] mt-1 mb-2">
                    {recipe.name}
                  </h3>
                  <p className="text-xs text-gray-500 leading-relaxed mb-4">
                    {recipe.description}
                  </p>
                </div>

                <Link
                  href={`/studio?preset=${recipe.id}`}
                  className="w-full py-3 bg-[#2b2233] hover:bg-[#ff4e74] text-white text-xs font-bold text-center rounded-full transition-colors flex items-center justify-center gap-2"
                >
                  <span>Build Juice</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to Action Banner */}
      <section className="py-24 px-6 max-w-5xl mx-auto text-center space-y-6">
        <h2 className="font-display font-extrabold text-4xl sm:text-5xl text-[#2b2233]">
          Ready to Craft Your Bottle?
        </h2>
        <p className="text-sm sm:text-base text-gray-600 max-w-xl mx-auto leading-relaxed">
          Pick your whole fruit combinations, choose an extraction machine, customize your recipe, and watch your blend come to life.
        </p>
        <div className="pt-2">
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 bg-[#ff4e74] hover:bg-[#e03a60] text-white px-9 py-4 rounded-full font-bold text-base shadow-xl shadow-[#ff4e74]/25 hover:scale-105 transition-all"
          >
            <span>Build Juice</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto bg-[#2b2233] text-white py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-white/70">
          <div className="flex items-center gap-2">
            <span className="font-display font-extrabold text-2xl text-white">Blendu</span>
            <span>· Cold-Pressed Juice Kitchen</span>
          </div>

          <div className="flex gap-6">
            <Link href="/studio" className="hover:text-white">Build Juice</Link>
            <Link href="/menu" className="hover:text-white">Menu</Link>
            <Link href="/track" className="hover:text-white">Track Order</Link>
            <Link href="/admin" className="hover:text-white">Admin</Link>
          </div>

          <div>
            © {new Date().getFullYear()} Blendu Studio. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
