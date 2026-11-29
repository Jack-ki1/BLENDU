'use client';

import React from 'react';
import { Activity, Flame, Shield, Droplets } from 'lucide-react';
import { Fruit } from '@/lib/catalog';

interface NutritionGaugeProps {
  selectedFruits: Fruit[];
  sizeMl: number;
}

export default function NutritionGauge({ selectedFruits, sizeMl }: NutritionGaugeProps) {
  if (selectedFruits.length === 0) {
    return (
      <div className="bg-white/60 backdrop-blur-md rounded-2xl p-4 border border-[#2b2233]/10 text-center text-xs text-[#2b2233]/60">
        Select fruits to view live nutritional profile
      </div>
    );
  }

  const avgKcalPer100 = selectedFruits.reduce((a, f) => a + f.kcal, 0) / selectedFruits.length;
  const totalKcal = Math.round((avgKcalPer100 * sizeMl) / 100);
  const sweetness = Math.round((selectedFruits.reduce((a, f) => a + f.sweetness, 0) / selectedFruits.length) * 10) / 10;
  const tartness = Math.round((selectedFruits.reduce((a, f) => a + f.tartness, 0) / selectedFruits.length) * 10) / 10;
  const thickness = Math.round((selectedFruits.reduce((a, f) => a + f.thickness, 0) / selectedFruits.length) * 10) / 10;
  const vitamins = [...new Set(selectedFruits.flatMap(f => f.vitamins))].slice(0, 4);

  return (
    <div className="bg-white/80 backdrop-blur-md rounded-2xl p-4 border border-[#2b2233]/10 shadow-sm space-y-3">
      <div className="flex items-center justify-between border-b border-gray-100 pb-2">
        <span className="font-bold text-xs uppercase tracking-wider text-[#2b2233]/70 flex items-center gap-1.5">
          <Activity className="w-3.5 h-3.5 text-[#ff4e74]" />
          Nutritional Radar ({sizeMl} ml)
        </span>
        <span className="flex items-center gap-1 text-xs font-extrabold text-[#2b2233] bg-[#f5f0e6] px-2 py-0.5 rounded-full">
          <Flame className="w-3 h-3 text-[#ff4e74]" />
          ≈ {totalKcal} kcal
        </span>
      </div>

      {/* Flavor Profile Bars */}
      <div className="space-y-2 text-xs">
        <div>
          <div className="flex justify-between font-medium text-[11px] mb-1">
            <span className="text-gray-600">Natural Sweetness</span>
            <span className="font-bold text-[#ff8a20]">{sweetness} / 5</span>
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#ffcf40] to-[#ff8a20] rounded-full transition-all duration-300"
              style={{ width: `${(sweetness / 5) * 100}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-medium text-[11px] mb-1">
            <span className="text-gray-600">Tartness & Zing</span>
            <span className="font-bold text-[#9ccc4a]">{tartness} / 5</span>
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#b4d58a] to-[#7dbb26] rounded-full transition-all duration-300"
              style={{ width: `${(tartness / 5) * 100}%` }}
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between font-medium text-[11px] mb-1">
            <span className="text-gray-600">Texture & Body</span>
            <span className="font-bold text-[#8b2b52]">{thickness} / 5</span>
          </div>
          <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#c2b0dc] to-[#8b2b52] rounded-full transition-all duration-300"
              style={{ width: `${(thickness / 5) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Vitamin Badges */}
      <div className="pt-1 flex flex-wrap gap-1.5">
        {vitamins.map(v => (
          <span
            key={v}
            className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#fff7ec] border border-[#f3e5ce] text-[#8f6805]"
          >
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}
