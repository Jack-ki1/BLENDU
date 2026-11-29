export interface Fruit {
  id: string;
  name: string;
  img: string; // Photo path
  color: string;
  price: number;
  kcal: number;
  tag: string;
  sweetness: number; // 1 - 5
  tartness: number; // 1 - 5
  thickness: number; // 1 - 5
  vitamins: string[];
}

export interface Machine {
  id: string;
  name: string;
  subtitle: string;
  desc: string;
  rpm: number;
  type: 'vortex' | 'coldpress' | 'centrifugal' | 'bullet' | 'press';
  nutrientRetention: number; // percentage
  pulpLevel: string;
  price: number;
  badge: string;
  iconName: string;
}

export interface Booster {
  id: string;
  name: string;
  desc: string;
  price: number;
  color: string;
  benefit: string;
}

export interface Program {
  id: string;
  name: string;
  desc: string;
  secs: number;
  price: number;
}

export interface Colourway {
  id: string;
  name: string;
  hex: string;
}

export interface BottleSize {
  id: string;
  ml: number;
  mult: number;
}

export interface SignatureRecipe {
  id: string;
  name: string;
  tagline: string;
  fruits: string[];
  machine: string;
  colourway: string;
  program: string;
  size: string;
  color: string;
  bgHex: string;
  bottlePhoto: string;
  description: string;
  kcal: number;
}

export const CATALOG = {
  currency: 'KES',
  baseFee: 100,
  deliveryFee: 200,
  freeOver: 2500,
  maxQty: 8,

  fruits: [
    {
      id: 'banana',
      name: 'Cavendish Banana',
      img: '/assets/photo/banana-1.png',
      color: '#f3d96b',
      price: 70,
      kcal: 89,
      tag: 'Potassium & Creaminess',
      sweetness: 4,
      tartness: 1,
      thickness: 5,
      vitamins: ['B6', 'Potassium', 'Manganese']
    },
    {
      id: 'strawberry',
      name: 'Wild Strawberry',
      img: '/assets/photo/strawberry-1.png',
      color: '#ef4f6f',
      price: 110,
      kcal: 32,
      tag: 'Vitamin C & Glow',
      sweetness: 3,
      tartness: 3,
      thickness: 2,
      vitamins: ['Vitamin C', 'Manganese', 'Folate']
    },
    {
      id: 'kiwi',
      name: 'Golden Kiwi',
      img: '/assets/photo/kiwi-1.png',
      color: '#9ccc4a',
      price: 100,
      kcal: 61,
      tag: 'Gut Health & Fibre',
      sweetness: 3,
      tartness: 4,
      thickness: 3,
      vitamins: ['Vitamin C', 'Vitamin K', 'Actinidin']
    },
    {
      id: 'blueberry',
      name: 'Highbush Blueberry',
      img: '/assets/photo/berry-2.png',
      color: '#5f63c4',
      price: 160,
      kcal: 57,
      tag: 'Anthocyanin Shield',
      sweetness: 3,
      tartness: 2,
      thickness: 3,
      vitamins: ['Antioxidants', 'Vitamin C', 'K1']
    },
    {
      id: 'mango',
      name: 'Alphonso Mango',
      img: '/assets/photo/mango-real.png',
      color: '#ffaa24',
      price: 120,
      kcal: 60,
      tag: 'Tropical Vitamin A',
      sweetness: 5,
      tartness: 1,
      thickness: 4,
      vitamins: ['Vitamin A', 'Vitamin C', 'Beta-Carotene']
    },
    {
      id: 'pineapple',
      name: 'Golden Pineapple',
      img: '/assets/photo/pineapple-real.png',
      color: '#f7d54a',
      price: 100,
      kcal: 50,
      tag: 'Bromelain Digestive',
      sweetness: 4,
      tartness: 3,
      thickness: 2,
      vitamins: ['Bromelain', 'Vitamin C', 'Manganese']
    },
    {
      id: 'orange',
      name: 'Valencia Orange',
      img: '/assets/photo/orange-real.png',
      color: '#ff8a20',
      price: 80,
      kcal: 47,
      tag: 'Immunity Juice',
      sweetness: 3,
      tartness: 3,
      thickness: 1,
      vitamins: ['Vitamin C', 'Flavonoids', 'Potassium']
    },
    {
      id: 'apple',
      name: 'Granny Smith Apple',
      img: '/assets/photo/apple-real.png',
      color: '#9ecb45',
      price: 70,
      kcal: 52,
      tag: 'Tart Pectin Fibre',
      sweetness: 2,
      tartness: 4,
      thickness: 2,
      vitamins: ['Pectin', 'Vitamin C', 'Quercetin']
    },
    {
      id: 'watermelon',
      name: 'Ruby Watermelon',
      img: '/assets/photo/watermelon-real.png',
      color: '#ff546d',
      price: 85,
      kcal: 30,
      tag: '92% Deep Hydration',
      sweetness: 4,
      tartness: 1,
      thickness: 1,
      vitamins: ['Lycopene', 'L-Citrulline', 'Vitamin A']
    },
    {
      id: 'cherry',
      name: 'Bing Cherry',
      img: '/assets/photo/cherry-real.png',
      color: '#b01838',
      price: 170,
      kcal: 63,
      tag: 'Melatonin & Recovery',
      sweetness: 4,
      tartness: 3,
      thickness: 3,
      vitamins: ['Polyphenols', 'Melatonin', 'Potassium']
    },
    {
      id: 'raspberry',
      name: 'Heritage Raspberry',
      img: '/assets/photo/berry-1.png',
      color: '#d9284d',
      price: 170,
      kcal: 52,
      tag: 'Metabolism Superberry',
      sweetness: 2,
      tartness: 4,
      thickness: 2,
      vitamins: ['Ellagic Acid', 'Fiber', 'Vitamin C']
    },
    {
      id: 'blackberry',
      name: 'Wild Blackberry',
      img: '/assets/photo/berry-3.png',
      color: '#341f48',
      price: 170,
      kcal: 43,
      tag: 'Cognitive Sharpness',
      sweetness: 3,
      tartness: 3,
      thickness: 3,
      vitamins: ['Bioflavonoids', 'Vitamin K', 'Manganese']
    },
    {
      id: 'peach',
      name: 'Georgia Peach',
      img: '/assets/photo/peach-real.png',
      color: '#ffb08a',
      price: 110,
      kcal: 39,
      tag: 'Beta-Carotene Glow',
      sweetness: 4,
      tartness: 2,
      thickness: 3,
      vitamins: ['Vitamin A', 'Vitamin C', 'Potassium']
    },
    {
      id: 'lemon',
      name: 'Sicilian Lemon',
      img: '/assets/photo/lemon-real.png',
      color: '#f6e24d',
      price: 60,
      kcal: 29,
      tag: 'Alkalizing Citrus Zing',
      sweetness: 1,
      tartness: 5,
      thickness: 1,
      vitamins: ['Vitamin C', 'Citric Acid', 'Bioflavonoids']
    },
    {
      id: 'tangerine',
      name: 'Sun-Ripened Tangerine',
      img: '/assets/photo/tangerine-real.png',
      color: '#ff9a2e',
      price: 75,
      kcal: 45,
      tag: 'Sweet Citrus Sunshine',
      sweetness: 4,
      tartness: 2,
      thickness: 1,
      vitamins: ['Vitamin C', 'Folate', 'Limonene']
    },
    {
      id: 'passion',
      name: 'Purple Passion Fruit',
      img: '/assets/photo/passion-real.png',
      color: '#7a2266',
      price: 140,
      kcal: 50,
      tag: 'Exotic Serotonin Boost',
      sweetness: 3,
      tartness: 4,
      thickness: 2,
      vitamins: ['Vitamin A', 'Vitamin C', 'Dietary Fiber']
    },
    {
      id: 'dragonfruit',
      name: 'Dragon Fruit (Pitaya)',
      img: '/assets/photo/dragonfruit-real.png',
      color: '#d41968',
      price: 180,
      kcal: 60,
      tag: 'Prebiotic Superfruit',
      sweetness: 3,
      tartness: 2,
      thickness: 3,
      vitamins: ['Antioxidants', 'Iron', 'Magnesium']
    },
    {
      id: 'pomegranate',
      name: 'Ruby Pomegranate',
      img: '/assets/photo/pomegranate-real.png',
      color: '#9e142e',
      price: 150,
      kcal: 70,
      tag: 'Punicalagin Cellular Shield',
      sweetness: 3,
      tartness: 3,
      thickness: 2,
      vitamins: ['Punicalagins', 'Vitamin K', 'Folate']
    },
    {
      id: 'mint',
      name: 'Fresh Wild Mint',
      img: '/assets/photo/mint-real.png',
      color: '#4fa85b',
      price: 50,
      kcal: 10,
      tag: 'Cooling Digestion Ease',
      sweetness: 1,
      tartness: 2,
      thickness: 1,
      vitamins: ['Menthol', 'Rosmarinic Acid', 'Vitamin A']
    }
  ] as Fruit[],

  machines: [
    {
      id: 'vortex',
      name: 'Vortex Commercial Blender',
      subtitle: '38,000 RPM · Vortex Aeration',
      desc: 'Pulverizes seeds and skins into ultra-smooth, creamy texture with rich velvety body.',
      rpm: 38000,
      type: 'vortex',
      nutrientRetention: 94,
      pulpLevel: 'Velvety & Thick',
      price: 0,
      badge: 'Most Popular',
      iconName: 'Zap'
    },
    {
      id: 'coldpress',
      name: 'Cold-Press Masticating Juicer',
      subtitle: '45 RPM · Zero Friction Heat',
      desc: 'Slow mechanical crushing auger extracts living enzymes, pure micro-filtered nectar with zero oxidation.',
      rpm: 45,
      type: 'coldpress',
      nutrientRetention: 99,
      pulpLevel: 'Zero Pulp · Crisp',
      price: 50,
      badge: 'Nutrient Max',
      iconName: 'Sparkles'
    },
    {
      id: 'centrifugal',
      name: 'Centrifugal Turbo Extractor',
      subtitle: '12,000 RPM · Spin-Filter',
      desc: 'High-speed micro-mesh extraction for an exceptionally light, thirst-quenching juice with lightning turnaround.',
      rpm: 12000,
      type: 'centrifugal',
      nutrientRetention: 89,
      pulpLevel: 'Ultra-Light Crisp',
      price: 30,
      badge: 'Fast & Pure',
      iconName: 'RotateCcw'
    },
    {
      id: 'bullet',
      name: 'Nutri-Bullet Personal Extractor',
      subtitle: '24,000 RPM · High-Density Fiber',
      desc: 'Inverted cyclonic chamber preserves 100% of whole fruit fiber for steady, sustained blood-sugar release.',
      rpm: 24000,
      type: 'bullet',
      nutrientRetention: 96,
      pulpLevel: 'High Fiber',
      price: 0,
      badge: 'Fiber Rich',
      iconName: 'Activity'
    },
    {
      id: 'press',
      name: 'Hydraulic Cold Citrus Press',
      subtitle: 'Heavy Mechanical Lever Press',
      desc: 'Direct cold squeeze without grinding bitter citrus peel rinds, delivering the sweetest, brightest citrus nectar.',
      rpm: 0,
      type: 'press',
      nutrientRetention: 98,
      pulpLevel: 'Fine Pulp Nectar',
      price: 40,
      badge: 'Citrus Artisan',
      iconName: 'ShieldCheck'
    }
  ] as Machine[],

  colourways: [
    { id: 'steel', name: 'Brushed Steel', hex: '#c9ccd1' },
    { id: 'onyx', name: 'Onyx Midnight', hex: '#212124' },
    { id: 'red', name: 'Candy Carmine', hex: '#c01f2f' },
    { id: 'pearl', name: 'Opal Pearl', hex: '#f4f1ea' }
  ] as Colourway[],

  programs: [
    { id: 'smooth', name: 'Silk Smoothie', desc: 'Thick, creamy emulsion · 0:45', secs: 45, price: 0 },
    { id: 'silky', name: 'Ultra-Fine Elixir', desc: 'Extended micro-pulse body · 1:00', secs: 60, price: 50 },
    { id: 'frappe', name: 'Iced Frappé & Chill', desc: 'Ice crushing vortex cycle · 0:30', secs: 30, price: 80 },
    { id: 'coldextract', name: 'Pure Cold Extract', desc: 'Gentle low-speed nectar flow · 1:15', secs: 75, price: 70 }
  ] as Program[],

  sizes: [
    { id: '350', ml: 350, mult: 0.8 },
    { id: '500', ml: 500, mult: 1.0 },
    { id: '750', ml: 750, mult: 1.4 }
  ] as BottleSize[],

  boosters: [
    { id: 'chia', name: 'Organic Chia Seeds', desc: 'Omega-3 fatty acids & sustained endurance', price: 60, color: '#4a4441', benefit: '+ Omega-3' },
    { id: 'protein', name: 'Plant Protein Isolate', desc: '15g organic pea & brown rice protein', price: 90, color: '#f5e4c3', benefit: '+15g Protein' },
    { id: 'spirulina', name: 'Blue-Green Spirulina', desc: 'Dense chlorophyll & cellular detox', price: 75, color: '#165b4c', benefit: 'Cellular Detox' },
    { id: 'ginger', name: 'Cold-Pressed Ginger', desc: 'Spicy digestive warmth & circulation boost', price: 40, color: '#e6b343', benefit: 'Immunity & Gut' },
    { id: 'pollen', name: 'Wild Bee Pollen', desc: 'Natural enzyme complex & allergy support', price: 70, color: '#f3c932', benefit: 'Energy Booster' }
  ] as Booster[],

  slots: [
    'Today · 2:00 PM – 4:00 PM',
    'Today · 5:00 PM – 7:00 PM',
    'Tomorrow · 8:00 AM – 10:00 AM',
    'Tomorrow · 12:00 PM – 2:00 PM',
    'Tomorrow · 5:00 PM – 7:00 PM'
  ],

  payments: [
    { id: 'mpesa', name: 'M-Pesa STK Push (Instant Prompt)', badge: 'Fastest' },
    { id: 'card_test', name: 'Credit / Debit Card (Secure Demo)', badge: 'Zero Fee' },
    { id: 'applepay', name: 'Apple Pay / Google Pay', badge: 'Contactless' },
    { id: 'cod', name: 'Pay on Delivery (Cash or Mobile)', badge: 'Flexible' }
  ],

  signatureRecipes: [
    {
      id: 'berry-burst',
      name: 'Wild Berry Antioxidant',
      tagline: 'Deep Ruby Energy · 4 Berries',
      fruits: ['strawberry', 'blueberry', 'raspberry', 'blackberry'],
      machine: 'vortex',
      colourway: 'onyx',
      program: 'smooth',
      size: '500',
      color: '#8b2b52',
      bgHex: '#C2B0DC',
      bottlePhoto: '/assets/photo/berry-0.png',
      description: 'A rich anthocyanin powerhouse bursting with wild berries and natural collagen-protective polyphenols.',
      kcal: 184
    },
    {
      id: 'tropical-glow',
      name: 'Tropical Gold Glow',
      tagline: 'Alphonso Mango & Sweet Pineapple',
      fruits: ['mango', 'pineapple', 'banana', 'orange'],
      machine: 'coldpress',
      colourway: 'steel',
      program: 'coldextract',
      size: '500',
      color: '#f5a418',
      bgHex: '#F7D54A',
      bottlePhoto: '/assets/photo/banana-0.png',
      description: 'Golden sunshine in a bottle with anti-inflammatory bromelain, beta-carotene, and natural sweetness.',
      kcal: 220
    },
    {
      id: 'green-detox',
      name: 'Crisp Kiwi Cleanse',
      tagline: 'Golden Kiwi & Tart Granny Smith',
      fruits: ['kiwi', 'apple', 'pineapple'],
      machine: 'centrifugal',
      colourway: 'pearl',
      program: 'silky',
      size: '500',
      color: '#8cb836',
      bgHex: '#B4D58A',
      bottlePhoto: '/assets/photo/kiwi-0.png',
      description: 'Ultra-crisp and alkalizing with active actinidin enzymes to reset digestion and restore natural balance.',
      kcal: 165
    },
    {
      id: 'ruby-hydrator',
      name: 'Crimson Hydration Wave',
      tagline: 'Ruby Watermelon & Bing Cherry',
      fruits: ['watermelon', 'strawberry', 'cherry'],
      machine: 'coldpress',
      colourway: 'red',
      program: 'smooth',
      size: '500',
      color: '#e43657',
      bgHex: '#FF7A90',
      bottlePhoto: '/assets/photo/strawberry-0.png',
      description: 'Deep cellular hydration packed with natural lycopene and tart recovery phytonutrients.',
      kcal: 142
    },
    {
      id: 'peach-velvet',
      name: 'Georgia Peach Sunrise',
      tagline: 'Sweet Georgia Peach & Golden Mango',
      fruits: ['peach', 'mango', 'banana', 'orange'],
      machine: 'coldpress',
      colourway: 'pearl',
      program: 'smooth',
      size: '500',
      color: '#ffb08a',
      bgHex: '#FCD5B5',
      bottlePhoto: '/assets/photo/banana-0.png',
      description: 'Velvety sweet Georgia peaches and sun-ripened mangoes cold-pressed with a bright splash of Valencia orange.',
      kcal: 195
    },
    {
      id: 'dragon-vitality',
      name: 'Dragon Fruit Pitaya Elixir',
      tagline: 'Red Pitaya & Wild Raspberry',
      fruits: ['dragonfruit', 'raspberry', 'strawberry', 'apple'],
      machine: 'vortex',
      colourway: 'red',
      program: 'silky',
      size: '500',
      color: '#d41968',
      bgHex: '#F6B6CE',
      bottlePhoto: '/assets/photo/strawberry-0.png',
      description: 'Electric magenta dragon fruit loaded with prebiotic fiber and antioxidant-rich heritage raspberries.',
      kcal: 172
    },
    {
      id: 'citrus-zing',
      name: 'Sicilian Lemon & Mint Shield',
      tagline: 'Whole Lemon, Tangerine & Mint',
      fruits: ['lemon', 'tangerine', 'apple', 'mint'],
      machine: 'press',
      colourway: 'steel',
      program: 'coldextract',
      size: '500',
      color: '#e4d232',
      bgHex: '#F6F0B2',
      bottlePhoto: '/assets/photo/kiwi-0.png',
      description: 'Crisp alkaline refreshment featuring whole Sicilian lemons, sweet tangerine, and soothing mountain mint.',
      kcal: 135
    },
    {
      id: 'ruby-pomegranate',
      name: 'Crimson Pomegranate Defense',
      tagline: 'Ruby Pomegranate & Bing Cherry',
      fruits: ['pomegranate', 'cherry', 'blueberry', 'watermelon'],
      machine: 'coldpress',
      colourway: 'onyx',
      program: 'smooth',
      size: '500',
      color: '#9e142e',
      bgHex: '#DF9AA5',
      bottlePhoto: '/assets/photo/berry-0.png',
      description: 'A deep crimson elixir rich in rare punicalagins, anthocyanins, and natural cellular recovery phytonutrients.',
      kcal: 178
    }
  ] as SignatureRecipe[]
};
