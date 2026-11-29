'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import { CATALOG } from '@/lib/catalog';
import { ArrowRight, Flame } from 'lucide-react';

export default function MenuPage() {
  return (
    <div className="min-h-screen bg-[#fffcf6] text-[#2b2233] flex flex-col">
      <Navbar />

      <main className="max-w-7xl mx-auto w-full px-6 py-12 flex-1">
        {/* Header */}
        <div className="max-w-3xl mb-12 space-y-3">
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#ff4e74]">
            Handcrafted Formulations
          </span>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl text-[#2b2233]">
            Menu
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Our head mixologists balanced these chef-crafted combinations for peak flavor, active living enzymes, and optimal bioavailability. Customize or build any of them to order.
          </p>
        </div>

        {/* Recipe Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {CATALOG.signatureRecipes.map((recipe) => (
            <div
              key={recipe.id}
              className="bg-white rounded-3xl p-6 sm:p-8 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col sm:flex-row gap-6 items-center"
            >
              {/* Bottle Visual Stage */}
              <div
                className="w-full sm:w-48 h-56 rounded-2xl flex items-center justify-center shrink-0 relative overflow-hidden"
                style={{ backgroundColor: recipe.bgHex }}
              >
                <Image
                  src={recipe.bottlePhoto}
                  alt={recipe.name}
                  width={130}
                  height={190}
                  className="object-contain drop-shadow-md hover:scale-105 transition-transform"
                />
                <span className="absolute bottom-3 left-3 text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/90 text-[#2b2233]">
                  500 ml
                </span>
              </div>

              {/* Recipe Details */}
              <div className="flex-1 flex flex-col justify-between h-full space-y-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#ff4e74]">
                      {recipe.tagline}
                    </span>
                    <span className="flex items-center gap-1 text-xs font-bold text-gray-500 bg-gray-50 px-2 py-0.5 rounded-md">
                      <Flame className="w-3 h-3 text-[#ff4e74]" />
                      ≈ {recipe.kcal} kcal
                    </span>
                  </div>

                  <h3 className="font-display font-extrabold text-2xl text-[#2b2233] mt-1">
                    {recipe.name}
                  </h3>
                  <p className="text-xs text-gray-600 leading-relaxed mt-2">
                    {recipe.description}
                  </p>
                </div>

                {/* Fruit Tags */}
                <div>
                  <span className="text-[10px] font-semibold text-gray-400 block mb-1">Ingredients:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {recipe.fruits.map((fId) => {
                      const fruit = CATALOG.fruits.find(f => f.id === fId);
                      return (
                        <span
                          key={fId}
                          className="text-[11px] font-medium px-2.5 py-1 rounded-full bg-[#f9f5ed] border border-[#ecdcc7] text-[#2b2233]"
                        >
                          {fruit?.name || fId}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Action Link to Studio */}
                <div className="pt-2">
                  <Link
                    href={`/studio?preset=${recipe.id}`}
                    className="inline-flex items-center gap-2 bg-[#2b2233] hover:bg-[#ff4e74] text-white px-5 py-2.5 rounded-full text-xs font-bold transition-all shadow-md"
                  >
                    <span>Build Juice</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
