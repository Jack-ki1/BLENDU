'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';

interface Slide {
  name: string;
  accent: string;
  bgHex: string;
  bottleImg: string;
  tagline: string;
  desc: string;
  fruits: Array<{
    src: string;
    alt: string;
    top: string;
    left: string;
    width: number;
    rotation: number;
    delay: string;
  }>;
}

const SLIDES: Slide[] = [
  {
    name: 'Berry',
    accent: '#8b2b52',
    bgHex: '#C2B0DC',
    bottleImg: '/assets/photo/berry-0.png',
    tagline: 'Wild Anthocyanin Shield',
    desc: 'Deep mountain berries loaded with polyphenols, dark antioxidants, and cell-defending vitamins.',
    fruits: [
      { src: '/assets/photo/berry-1.png', alt: 'Raspberry', top: '22%', left: '26%', width: 130, rotation: -12, delay: '0s' },
      { src: '/assets/photo/berry-2.png', alt: 'Blueberry', top: '26%', left: '68%', width: 140, rotation: 15, delay: '1s' },
      { src: '/assets/photo/berry-3.png', alt: 'Blackberry', top: '64%', left: '22%', width: 150, rotation: 8, delay: '2s' },
      { src: '/assets/photo/strawberry-1.png', alt: 'Strawberry', top: '70%', left: '69%', width: 140, rotation: -20, delay: '1.5s' }
    ]
  },
  {
    name: 'Kiwi',
    accent: '#477416',
    bgHex: '#B4D58A',
    bottleImg: '/assets/photo/kiwi-0.png',
    tagline: 'Actinidin Gut Rebalance',
    desc: 'Golden kiwi and crisp green apples for clean digestion, natural energy, and vibrant immunity.',
    fruits: [
      { src: '/assets/photo/kiwi-1.png', alt: 'Kiwi Slice', top: '24%', left: '24%', width: 145, rotation: 25, delay: '0.5s' },
      { src: '/assets/photo/apple-real.png', alt: 'Granny Smith Apple', top: '27%', left: '68%', width: 140, rotation: -15, delay: '1.8s' },
      { src: '/assets/photo/kiwi-2.png', alt: 'Kiwi Half', top: '66%', left: '25%', width: 135, rotation: -10, delay: '1.2s' },
      { src: '/assets/photo/pineapple-real.png', alt: 'Pineapple Slice', top: '68%', left: '70%', width: 150, rotation: 18, delay: '2.2s' }
    ]
  },
  {
    name: 'Banana',
    accent: '#8f6805',
    bgHex: '#F7D54A',
    bottleImg: '/assets/photo/banana-0.png',
    tagline: 'Potassium Sunshine Wave',
    desc: 'Sweet Cavendish bananas paired with tropical Alphonso mangoes for long-lasting endurance.',
    fruits: [
      { src: '/assets/photo/banana-1.png', alt: 'Banana Slices', top: '20%', left: '24%', width: 160, rotation: -18, delay: '0s' },
      { src: '/assets/photo/mango-real.png', alt: 'Alphonso Mango', top: '25%', left: '68%', width: 155, rotation: 14, delay: '1.4s' },
      { src: '/assets/photo/orange-real.png', alt: 'Valencia Orange', top: '66%', left: '22%', width: 140, rotation: -8, delay: '2s' },
      { src: '/assets/photo/banana-2.png', alt: 'Banana Bunch', top: '70%', left: '69%', width: 145, rotation: 22, delay: '1s' }
    ]
  },
  {
    name: 'Strawberry',
    accent: '#9e1c39',
    bgHex: '#FF7A90',
    bottleImg: '/assets/photo/strawberry-0.png',
    tagline: 'Crimson Collagen Glow',
    desc: 'Field-ripened wild strawberries and ruby watermelon providing deep cellular skin hydration.',
    fruits: [
      { src: '/assets/photo/strawberry-1.png', alt: 'Wild Strawberry', top: '22%', left: '25%', width: 140, rotation: 12, delay: '0.8s' },
      { src: '/assets/photo/watermelon-real.png', alt: 'Ruby Watermelon', top: '25%', left: '68%', width: 155, rotation: -14, delay: '1.6s' },
      { src: '/assets/photo/cherry-real.png', alt: 'Bing Cherries', top: '65%', left: '23%', width: 145, rotation: 16, delay: '2.4s' },
      { src: '/assets/photo/strawberry-2.png', alt: 'Fresh Berry', top: '69%', left: '71%', width: 140, rotation: -22, delay: '1.2s' }
    ]
  }
];

const STEPS = [
  { step: '01', title: 'Pick Fresh Fruits', desc: 'Choose 2 to 5 whole fruits' },
  { step: '02', title: 'Pick Machine', desc: 'Select authentic extraction' },
  { step: '03', title: 'Watch Cold Blend', desc: 'Real-time studio blending' },
  { step: '04', title: 'Cold-Chain Delivery', desc: 'Chilled in recyclable glass' }
];

export default function HeroSlider() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isFlipping, setIsFlipping] = useState(false);
  const current = SLIDES[currentIdx];

  const triggerSlide = (nextIndex: number) => {
    if (isFlipping) return;
    setIsFlipping(true);
    setTimeout(() => {
      setCurrentIdx(nextIndex);
      setTimeout(() => {
        setIsFlipping(false);
      }, 450);
    }, 450);
  };

  const prev = () => triggerSlide(currentIdx === 0 ? SLIDES.length - 1 : currentIdx - 1);
  const next = () => triggerSlide(currentIdx === SLIDES.length - 1 ? 0 : currentIdx + 1);

  // Auto-swipe continuously every 5 seconds with creative page flip transition
  useEffect(() => {
    const timer = setInterval(() => {
      triggerSlide((currentIdx + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [currentIdx, isFlipping]);

  // Keyboard navigation
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [currentIdx, isFlipping]);

  return (
    <div
      className="relative w-full h-[95vh] min-h-[760px] max-h-[1100px] flex items-center justify-center overflow-hidden transition-colors duration-1000 ease-out select-none"
      style={{ backgroundColor: current.bgHex }}
    >
      {/* Background Ambience & Radial Glow */}
      <div className="absolute inset-0 bg-radial-gradient from-white/35 via-transparent to-black/15 pointer-events-none" />

      {/* Huge Background Flavor Wordmark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden">
        <span className="font-display font-extrabold text-[23vw] uppercase tracking-tighter text-white/25 leading-none select-none transition-all duration-700">
          {current.name}
        </span>
      </div>

      {/* LEFT CORNER: Long Vertical Step Spine with 4 Glass Circles */}
      <div className="absolute left-6 md:left-12 top-1/2 -translate-y-1/2 z-30 flex flex-col items-center">
        {/* Vertical Spine Line */}
        <div className="relative flex flex-col justify-between items-center py-4 h-72 sm:h-84 md:h-96">
          <div className="absolute top-0 bottom-0 w-0.5 bg-white/30 backdrop-blur-md rounded-full -z-10" />

          {/* Active Height Progress Fill */}
          <div
            className="absolute top-0 w-0.5 bg-white rounded-full transition-all duration-700 -z-10 shadow-[0_0_12px_rgba(255,255,255,0.8)]"
            style={{
              height: `${(currentIdx / (STEPS.length - 1)) * 100}%`
            }}
          />

          {STEPS.map((s, idx) => {
            const isActive = idx === currentIdx;
            const isCompleted = idx <= currentIdx;
            return (
              <div
                key={s.step}
                className="group relative flex items-center gap-3 cursor-pointer"
                onClick={() => triggerSlide(idx)}
              >
                {/* 4 Sleek Glass Circles */}
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center font-display font-extrabold text-xs transition-all duration-500 shadow-md ${
                    isActive
                      ? 'bg-white text-[#2b2233] scale-125 ring-4 ring-white/40 shadow-xl'
                      : isCompleted
                      ? 'bg-white/80 text-[#2b2233] scale-105'
                      : 'bg-white/20 hover:bg-white/40 backdrop-blur-md text-white border border-white/40'
                  }`}
                >
                  {s.step}
                </div>

                {/* Step Tooltip Pill */}
                <div className="hidden lg:flex flex-col opacity-0 group-hover:opacity-100 transition-all duration-300 pointer-events-none absolute left-14 bg-white/90 backdrop-blur-md px-3.5 py-1.5 rounded-2xl shadow-xl border border-white/80 text-[#2b2233] whitespace-nowrap">
                  <span className="font-extrabold text-[11px] uppercase tracking-wider text-[#ff4e74]">
                    Step {s.step}
                  </span>
                  <span className="font-bold text-xs">{s.title}</span>
                  <span className="text-[10px] text-gray-500">{s.desc}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Floating Fruit Pieces with Parallax */}
      <div className="absolute inset-0 pointer-events-none z-10 max-w-6xl mx-auto">
        {current.fruits.map((f, idx) => (
          <div
            key={`${current.name}-${f.alt}-${idx}`}
            className="absolute transition-all duration-700 ease-out hidden sm:block animate-float-slow"
            style={{
              top: f.top,
              left: f.left,
              transform: `rotate(${f.rotation}deg)`,
              animationDelay: f.delay
            }}
          >
            <div className="relative drop-shadow-[0_20px_25px_rgba(0,0,0,0.18)] hover:scale-110 transition-transform duration-300">
              <Image
                src={f.src}
                alt={f.alt}
                width={f.width}
                height={f.width}
                className="object-contain"
                priority
              />
            </div>
          </div>
        ))}
      </div>

      {/* 3D PAGE-FLIP STAGE CONTAINER */}
      <div
        className="relative z-20 flex flex-col items-center justify-center pt-16 sm:pt-20 md:pt-24 transition-all duration-500 ease-in-out"
        style={{
          perspective: '1600px',
          transformStyle: 'preserve-3d'
        }}
      >
        <div
          className={`flex flex-col items-center justify-center transition-all duration-500 ease-out ${
            isFlipping
              ? 'rotate-y-[-65deg] scale-95 opacity-0 blur-sm translate-x-[-120px]'
              : 'rotate-y-0 scale-100 opacity-100 blur-0 translate-x-0'
          }`}
          style={{
            transformOrigin: 'left center'
          }}
        >
          {/* Soft Ground Contact Shadow */}
          <div className="absolute -bottom-6 w-72 h-14 bg-black/30 blur-2xl rounded-full pointer-events-none" />

          {/* Bottle Image with Floating Physics (Moved downwards & unoccluded) */}
          <div className="relative w-64 sm:w-80 md:w-92 h-[460px] sm:h-[520px] md:h-[560px] drop-shadow-[0_30px_45px_rgba(0,0,0,0.28)] hover:scale-105 transition-transform duration-500">
            <Image
              src={current.bottleImg}
              alt={`${current.name} Blendu Juice Bottle`}
              fill
              className="object-contain"
              priority
            />
          </div>

          {/* Recipe Tagline Badge */}
          <div className="mt-4 bg-white/90 backdrop-blur-md px-6 py-2 rounded-full border border-white/60 shadow-lg text-center">
            <p className="font-extrabold text-xs uppercase tracking-widest text-[#2b2233]">
              {current.tagline}
            </p>
          </div>
        </div>
      </div>

      {/* Slider Controls (Previous / Next Buttons) */}
      <button
        onClick={prev}
        aria-label="Previous Flavor"
        className="absolute left-6 bottom-10 z-30 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md border border-white/30 text-white flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg"
      >
        <ArrowLeft className="w-5 h-5" />
      </button>

      {/* Central Launch CTA: Simply 'Build Juice' */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-30">
        <Link
          href={`/studio?preset=${current.name.toLowerCase()}`}
          className="flex items-center gap-2 bg-[#2b2233] hover:bg-[#1a1420] text-white px-9 py-4 rounded-full font-extrabold text-sm tracking-widest uppercase shadow-2xl hover:scale-105 transition-all duration-300 group"
        >
          <span>Build Juice</span>
          <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>

      <button
        onClick={next}
        aria-label="Next Flavor"
        className="absolute right-6 bottom-10 z-30 w-12 h-12 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur-md border border-white/30 text-white flex items-center justify-center transition-all duration-200 hover:scale-110 shadow-lg"
      >
        <ArrowRight className="w-5 h-5" />
      </button>
    </div>
  );
}
