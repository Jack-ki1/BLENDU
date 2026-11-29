'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Volume2, VolumeX, Camera, RotateCcw } from 'lucide-react';
import { Fruit, Machine, Colourway, BottleSize, Program } from '@/lib/catalog';

interface Studio3DProps {
  selectedFruits: Fruit[];
  machine: Machine;
  colourway: Colourway;
  program: Program;
  size: BottleSize;
  juiceName: string;
  isBlending: boolean;
  blendComplete: boolean;
  onBlendFinished: () => void;
  onReset: () => void;
}

export default function Studio3D({
  selectedFruits,
  machine,
  colourway,
  program,
  size,
  juiceName,
  isBlending,
  blendComplete,
  onBlendFinished,
  onReset
}: Studio3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // References to Three.js objects
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const machineGroupRef = useRef<THREE.Group | null>(null);
  const bottleGroupRef = useRef<THREE.Group | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const motorOscRef = useRef<OscillatorNode | null>(null);

  // Audio synthesis helper
  const playSound = (type: 'motor' | 'crunch' | 'chime' | 'stop') => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume();

      if (type === 'motor') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = machine.type === 'coldpress' ? 'triangle' : 'sawtooth';
        osc.frequency.setValueAtTime(machine.type === 'coldpress' ? 65 : 120, ctx.currentTime);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        motorOscRef.current = osc;
      } else if (type === 'stop') {
        if (motorOscRef.current) {
          motorOscRef.current.stop();
          motorOscRef.current.disconnect();
          motorOscRef.current = null;
        }
      } else if (type === 'chime') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // A5
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.85);
      }
    } catch {
      // Audio not permitted without user gesture
    }
  };

  // Compute blended color with realistic natural saturation
  const computeBlendedColor = (): THREE.Color => {
    if (selectedFruits.length === 0) return new THREE.Color('#f5a623');
    const c = new THREE.Color(0, 0, 0);
    selectedFruits.forEach(f => {
      c.add(new THREE.Color(f.color).multiplyScalar(1 / selectedFruits.length));
    });
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    return new THREE.Color().setHSL(hsl.h, Math.min(0.92, hsl.s * 1.3), Math.min(0.62, Math.max(0.40, hsl.l)));
  };

  // Generate dynamic 2D canvas designer apothecary label for the bottle
  const generateLabelTexture = async (): Promise<THREE.CanvasTexture> => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 720;
    const ctx = canvas.getContext('2d')!;
    const mixColor = computeBlendedColor();
    const hexAccent = '#' + mixColor.clone().multiplyScalar(0.7).getHexString();

    // Background label container (Ivory Matte Paper)
    ctx.fillStyle = '#fdfbf7';
    ctx.roundRect(16, 16, 992, 688, 36);
    ctx.fill();

    // Elegant Outer Border
    ctx.strokeStyle = '#e2d9cc';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Inner Gold/Foil Hairline Border
    ctx.strokeStyle = '#c8bba8';
    ctx.lineWidth = 1;
    ctx.strokeRect(32, 32, 960, 656);

    // Header Brandmark Logo
    ctx.textAlign = 'center';
    ctx.fillStyle = hexAccent;
    ctx.font = '800 124px "Baloo 2", sans-serif';
    ctx.fillText('Blendu', 512, 165);

    // Subtitle & Est stamp
    ctx.fillStyle = '#7a6a57';
    ctx.font = '600 24px "Poppins", sans-serif';
    ctx.letterSpacing = '6px';
    ctx.fillText('COLD-PRESSED KITCHEN · EST. 2026', 512, 215);
    ctx.letterSpacing = '0px';

    // Thin separator line with diamond
    ctx.strokeStyle = '#ded3c3';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(180, 250);
    ctx.lineTo(844, 250);
    ctx.stroke();

    // Juice Name
    ctx.fillStyle = '#2b2233';
    ctx.font = '800 italic 62px "Baloo 2", sans-serif';
    ctx.fillText(juiceName || 'My Signature Mix', 512, 360);

    // Ingredients Lineup
    ctx.fillStyle = '#5c4d3d';
    ctx.font = '600 28px "Poppins", sans-serif';
    const fruitNames = selectedFruits.map(f => f.name.toUpperCase()).join(' · ');
    ctx.fillText(fruitNames.slice(0, 50), 512, 420);

    // Extraction & Volume Spec Badges
    ctx.fillStyle = hexAccent;
    ctx.font = '700 24px "Poppins", sans-serif';
    ctx.fillText(`${size.ml} ML · ${machine.name.toUpperCase()}`, 512, 485);

    ctx.fillStyle = '#8f7b65';
    ctx.font = '600 20px "Poppins", sans-serif';
    ctx.fillText('100% WHOLE FRUIT · ZERO ADDED SUGAR · RAW & LIVING ENZYMES', 512, 535);

    // Bottom Apothecary Stamp / Barcode Simulation
    ctx.fillStyle = '#2b2233';
    ctx.font = '700 16px "Courier New", monospace';
    ctx.fillText('BATCH #2026-RAW-CHILLED · SERVE COLD · KEEP REFRIGERATED', 512, 610);

    // Simulated Barcode Bars
    ctx.fillStyle = '#3a312a';
    const barStartY = 635;
    for (let x = 320; x < 704; x += 6) {
      if ((x * 13) % 7 > 2) {
        ctx.fillRect(x, barStartY, 3, 24);
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  };

  // Build the Upright Vertical Juice Bottle with High PBR Realism
  const buildVerticalBottle = async (): Promise<THREE.Group> => {
    const group = new THREE.Group();
    const mixColor = computeBlendedColor();

    // Real Flint Glass Material
    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.98,
      thickness: 0.5,
      roughness: 0.02,
      ior: 1.52,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      attenuationColor: new THREE.Color(0xffffff),
      attenuationDistance: 1.2,
      side: THREE.DoubleSide
    });

    // Rich Cold-Pressed Liquid Material with Sub-surface Depth
    const liquidMaterial = new THREE.MeshPhysicalMaterial({
      color: mixColor,
      roughness: 0.16,
      clearcoat: 0.9,
      transmission: 0.25,
      thickness: 1.2,
      ior: 1.34,
      attenuationColor: mixColor.clone().multiplyScalar(0.7),
      attenuationDistance: 0.8
    });

    // Brushed Anodized Metallic Screw Cap Material
    const capMaterial = new THREE.MeshPhysicalMaterial({
      color: colourway.hex === '#f4f1ea' ? 0xdcd3c3 : new THREE.Color(colourway.hex),
      metalness: 0.92,
      roughness: 0.22,
      clearcoat: 0.6
    });

    // 1. High-Density Upright Outer Bottle Glass Profile (Lathe Geometry along Y-axis)
    // Points [radius, y-height] — authentic curved Boston round juice bottle
    const bottlePoints = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.88, 0),
      new THREE.Vector2(0.98, 0.12),
      new THREE.Vector2(1.02, 0.35),
      new THREE.Vector2(1.02, 3.15),
      new THREE.Vector2(0.98, 3.42),
      new THREE.Vector2(0.85, 3.68),
      new THREE.Vector2(0.68, 3.92),
      new THREE.Vector2(0.56, 4.12),
      new THREE.Vector2(0.54, 4.45),
      new THREE.Vector2(0.58, 4.48), // Glass bead rim collar
      new THREE.Vector2(0.58, 4.58),
      new THREE.Vector2(0.52, 4.58), // Rim top
      new THREE.Vector2(0.48, 4.52), // Inner lip
      new THREE.Vector2(0.48, 4.10), // Inner neck
      new THREE.Vector2(0.62, 3.85),
      new THREE.Vector2(0.80, 3.60),
      new THREE.Vector2(0.92, 3.35),
      new THREE.Vector2(0.94, 3.10),
      new THREE.Vector2(0.94, 0.38),
      new THREE.Vector2(0.90, 0.22),
      new THREE.Vector2(0.82, 0.16),
      new THREE.Vector2(0, 0.16) // Thick solid glass punt
    ];
    const bottleGeom = new THREE.LatheGeometry(bottlePoints, 80);
    const bottleMesh = new THREE.Mesh(bottleGeom, glassMaterial);
    bottleMesh.castShadow = true;
    bottleMesh.receiveShadow = true;
    group.add(bottleMesh);

    // 2. Upright Liquid Column with Realistic Meniscus
    const liquidPoints = [
      new THREE.Vector2(0, 0.18),
      new THREE.Vector2(0.88, 0.18),
      new THREE.Vector2(0.92, 0.38),
      new THREE.Vector2(0.92, 3.12),
      new THREE.Vector2(0.88, 3.32),
      new THREE.Vector2(0.78, 3.58),
      new THREE.Vector2(0.60, 3.82),
      new THREE.Vector2(0.47, 4.05),
      new THREE.Vector2(0, 4.05)
    ];
    const liquidGeom = new THREE.LatheGeometry(liquidPoints, 80);
    const liquidMesh = new THREE.Mesh(liquidGeom, liquidMaterial);
    group.add(liquidMesh);

    // Frothy Top Meniscus Surface Disc
    const frothMat = new THREE.MeshStandardMaterial({
      color: mixColor.clone().offsetHSL(0, -0.15, 0.12),
      roughness: 0.45
    });
    const frothDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.04, 48),
      frothMat
    );
    frothDisc.position.y = 4.05;
    group.add(frothDisc);

    // 3. Upright Ribbed/Knurled Screw Cap on Top (at y = 4.45)
    const capBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.60, 0.60, 0.52, 64),
      capMaterial
    );
    capBody.position.y = 4.48;
    capBody.castShadow = true;
    group.add(capBody);

    // Tamper-evident seal band ring
    const sealBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.59, 0.025, 16, 64),
      new THREE.MeshStandardMaterial({ color: 0xb5b8bd, metalness: 0.95, roughness: 0.15 })
    );
    sealBand.rotation.x = Math.PI / 2;
    sealBand.position.y = 4.22;
    group.add(sealBand);

    // 4. Dynamic Label Mesh around circumference
    const labelTex = await generateLabelTexture();
    const labelGeom = new THREE.CylinderGeometry(1.028, 1.028, 2.3, 64, 1, true, -1.8, 3.6);
    const labelMat = new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.5,
      transparent: true,
      side: THREE.DoubleSide
    });
    const labelMesh = new THREE.Mesh(labelGeom, labelMat);
    labelMesh.position.y = 1.82;
    group.add(labelMesh);

    group.position.set(0, 0, 0);
    return group;
  };

  // Build the Authentic High-Fidelity 3D Machine
  const buildMachine = (): THREE.Group => {
    const group = new THREE.Group();
    const primaryMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colourway.hex),
      metalness: 0.45,
      roughness: 0.28,
      clearcoat: 0.8
    });
    const brushedSteelMat = new THREE.MeshStandardMaterial({
      color: 0xd8dde3,
      metalness: 0.95,
      roughness: 0.18
    });
    const darkRubberMat = new THREE.MeshStandardMaterial({
      color: 0x18181c,
      roughness: 0.85,
      metalness: 0.05
    });
    const tritanGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transmission: 0.96,
      thickness: 0.35,
      roughness: 0.04,
      ior: 1.49,
      clearcoat: 1.0
    });

    if (machine.type === 'coldpress') {
      // 1. Cold-Press Masticating Slow Juicer
      // Sleek vertical motor tower
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.35, 2.2, 64), primaryMat);
      tower.position.y = 1.1;
      tower.castShadow = true;
      group.add(tower);

      // Chrome accent ring
      const chromeBand = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.08, 64), brushedSteelMat);
      chromeBand.position.y = 1.85;
      group.add(chromeBand);

      // Clear Extraction Drum
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.9, 64), tritanGlassMat);
      drum.position.y = 2.95;
      group.add(drum);

      // Dark Ultem Crushing Auger Spiral
      const augerCore = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 1.7, 32), darkRubberMat);
      augerCore.position.y = 2.95;
      group.add(augerCore);

      // Juice Outlet Spout with Smart Cap
      const juiceSpout = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.85, 32), brushedSteelMat);
      juiceSpout.position.set(0.95, 2.35, 0);
      juiceSpout.rotation.z = -Math.PI / 4;
      group.add(juiceSpout);

      // Pulp discharge chute
      const pulpChute = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.65), darkRubberMat);
      pulpChute.position.set(-0.95, 2.35, 0);
      group.add(pulpChute);

      // Top Feeding Hopper Lid
      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.12, 0.75, 64), darkRubberMat);
      hopper.position.y = 4.0;
      group.add(hopper);
    } else if (machine.type === 'centrifugal') {
      // 2. Centrifugal Turbo Extractor
      // Conical stainless chassis
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.6, 1.8, 64), brushedSteelMat);
      base.position.y = 0.9;
      base.castShadow = true;
      group.add(base);

      // Polycarbonate juice bowl
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.35, 1.2, 64), tritanGlassMat);
      bowl.position.y = 2.2;
      group.add(bowl);

      // Titanium micro-mesh spin filter inside
      const meshFilter = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 48), primaryMat);
      meshFilter.position.y = 2.15;
      group.add(meshFilter);

      // Extra-wide 3" Stainless Feed Chute
      const feedChute = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.6, 48), brushedSteelMat);
      feedChute.position.set(0, 3.4, 0);
      group.add(feedChute);

      // Heavy Safety Locking Arm spanning across the top
      const lockArm = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.08, 16, 48, Math.PI), brushedSteelMat);
      lockArm.rotation.x = Math.PI / 2;
      lockArm.position.y = 2.65;
      group.add(lockArm);
    } else if (machine.type === 'bullet') {
      // 3. Nutri-Bullet Personal Nutri-Cup
      // Cyclonic power base
      const motorBase = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 2.0, 64), primaryMat);
      motorBase.position.y = 1.0;
      motorBase.castShadow = true;
      group.add(motorBase);

      const trimRing = new THREE.Mesh(new THREE.CylinderGeometry(1.14, 1.14, 0.1, 64), brushedSteelMat);
      trimRing.position.y = 1.95;
      group.add(trimRing);

      // Inverted Ribbed Extraction Cup
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.88, 2.3, 64), tritanGlassMat);
      cup.position.y = 3.1;
      group.add(cup);

      // Blade base collar
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, 0.4, 48), darkRubberMat);
      collar.position.y = 2.1;
      group.add(collar);
    } else if (machine.type === 'press') {
      // 4. Hydraulic Citrus & Pomegranate Press
      // Heavy cast iron base
      const heavyBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 2.6), darkRubberMat);
      heavyBase.position.y = 0.28;
      group.add(heavyBase);

      // Dual chrome vertical pillar column
      const pillarL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.4, 32), brushedSteelMat);
      pillarL.position.set(-0.6, 2.4, -0.6);
      group.add(pillarL);
      const pillarR = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.4, 32), brushedSteelMat);
      pillarR.position.set(0.6, 2.4, -0.6);
      group.add(pillarR);

      // Perforated stainless steel strainer cone & cup
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.1, 32), brushedSteelMat);
      cone.position.set(0, 1.45, 0);
      group.add(cone);

      // Heavy mechanical press lever handle
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 3.4, 16), brushedSteelMat);
      lever.position.set(0, 4.1, 0.5);
      lever.rotation.x = Math.PI / 4.2;
      group.add(lever);
    } else {
      // 5. Default: Vortex Commercial Blender (Vitamix Pro Grade)
      // Sculpted die-cast base
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.48, 1.7, 64), primaryMat);
      base.position.y = 0.85;
      base.castShadow = true;
      group.add(base);

      // Brushed stainless console faceplate
      const consolePlate = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 0.08), brushedSteelMat);
      consolePlate.position.set(0, 0.95, 1.32);
      group.add(consolePlate);

      // Digital speed dial knob with LED ring
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.18, 48), darkRubberMat);
      dial.rotation.x = Math.PI / 2;
      dial.position.set(0, 0.95, 1.42);
      group.add(dial);

      const dialCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 32), brushedSteelMat);
      dialCap.rotation.x = Math.PI / 2;
      dialCap.position.set(0, 0.95, 1.52);
      group.add(dialCap);

      // Heavy Neoprene centering jar pad
      const jarPad = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.25, 48), darkRubberMat);
      jarPad.position.y = 1.78;
      group.add(jarPad);

      // Clear Tritan Blending Jar with beveled profile
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 0.88, 2.7, 48), tritanGlassMat);
      jar.position.y = 3.05;
      group.add(jar);

      // 4-blade laser-cut stainless blade assembly inside jar
      const blades = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.04, 0.7), brushedSteelMat);
      blades.position.y = 1.95;
      group.add(blades);

      // Heavy molded rubber handle
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.11, 16, 32, Math.PI), darkRubberMat);
      handle.rotation.z = -Math.PI / 2;
      handle.position.set(1.2, 3.05, 0);
      group.add(handle);

      // Tight-fitting rubber lid with tamper center cap
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.22, 0.32, 48), darkRubberMat);
      lid.position.y = 4.45;
      group.add(lid);

      const tamperCap = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.45, 32), tritanGlassMat);
      tamperCap.position.y = 4.7;
      group.add(tamperCap);
    }

    return group;
  };

  // Main Three.js Scene Setup
  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth;
    const height = containerRef.current.clientHeight;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas: canvasRef.current,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;

    // Scene with RoomEnvironment reflections
    const scene = new THREE.Scene();
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 3.0, 11.5);
    cameraRef.current = camera;

    // Orbit Controls
    const controls = new OrbitControls(camera, canvasRef.current);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.minDistance = 5.5;
    controls.maxDistance = 18;
    controls.minPolarAngle = 0.85;
    controls.maxPolarAngle = 1.62;
    controls.target.set(0, 2.3, 0);
    controlsRef.current = controls;

    // Studio Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfffdf7, 3.2);
    keyLight.position.set(6, 10, 8);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xfff5e6, 1.4);
    fillLight.position.set(-6, 6, 6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xdbeafe, 2.0);
    rimLight.position.set(-6, 7, -6);
    scene.add(rimLight);

    // Illuminated Studio Turntable Pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(3.6, 3.8, 0.45, 80),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.15 })
    );
    pedestal.position.y = -0.22;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    // Glowing LED Ring on Turntable Edge
    const ledRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.62, 0.025, 16, 80),
      new THREE.MeshBasicMaterial({ color: 0xff4e74 })
    );
    ledRing.rotation.x = Math.PI / 2;
    ledRing.position.y = 0.01;
    scene.add(ledRing);

    // Initial Machine Mount
    const machineGroup = buildMachine();
    scene.add(machineGroup);
    machineGroupRef.current = machineGroup;

    // Resize Handler
    const handleResize = () => {
      if (!containerRef.current || !renderer || !camera) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', handleResize);

    // Render Loop
    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      renderer.dispose();
      playSound('stop');
    };
  }, []);

  // Update machine when machine type or colourway changes
  useEffect(() => {
    if (!sceneRef.current || blendComplete) return;
    if (machineGroupRef.current) {
      sceneRef.current.remove(machineGroupRef.current);
    }
    const newMachine = buildMachine();
    sceneRef.current.add(newMachine);
    machineGroupRef.current = newMachine;
  }, [machine, colourway, blendComplete]);

  // Handle Blending Animation & Upright Bottle Reveal
  useEffect(() => {
    if (!isBlending || !sceneRef.current) return;

    playSound('motor');

    let shakeInterval: NodeJS.Timeout;

    // Machine shaking physics
    if (machineGroupRef.current) {
      shakeInterval = setInterval(() => {
        if (machineGroupRef.current) {
          machineGroupRef.current.position.x = (Math.random() - 0.5) * 0.08;
          machineGroupRef.current.position.z = (Math.random() - 0.5) * 0.08;
        }
      }, 30);
    }

    const timer = setTimeout(async () => {
      clearInterval(shakeInterval);
      playSound('stop');
      playSound('chime');

      // Fade out machine
      if (machineGroupRef.current && sceneRef.current) {
        machineGroupRef.current.position.set(0, 0, 0);
        sceneRef.current.remove(machineGroupRef.current);
      }

      // Build & Reveal Upright Bottle
      const bottle = await buildVerticalBottle();
      if (sceneRef.current) {
        bottle.scale.set(0.001, 0.001, 0.001);
        sceneRef.current.add(bottle);
        bottleGroupRef.current = bottle;

        // Animate pop-in
        let scale = 0.001;
        const popInInterval = setInterval(() => {
          scale += 0.06;
          if (scale >= 1) {
            bottle.scale.set(1, 1, 1);
            clearInterval(popInInterval);
            onBlendFinished();
          } else {
            bottle.scale.set(scale, scale, scale);
          }
        }, 16);
      }
    }, 3800);

    return () => {
      clearTimeout(timer);
      clearInterval(shakeInterval);
      playSound('stop');
    };
  }, [isBlending]);

  // Reset to initial machine state
  const handleInternalReset = () => {
    if (bottleGroupRef.current && sceneRef.current) {
      sceneRef.current.remove(bottleGroupRef.current);
      bottleGroupRef.current = null;
    }
    if (sceneRef.current) {
      const newMachine = buildMachine();
      sceneRef.current.add(newMachine);
      machineGroupRef.current = newMachine;
    }
    if (controlsRef.current && cameraRef.current) {
      cameraRef.current.position.set(0, 3.0, 11.5);
      controlsRef.current.target.set(0, 2.3, 0);
      controlsRef.current.update();
    }
    onReset();
  };

  // Export high-res PNG bottle snapshot
  const takeSnapshot = () => {
    if (!rendererRef.current) return;
    const dataUrl = rendererRef.current.domElement.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `blendu-${(juiceName || 'custom-mix').toLowerCase().replace(/\s+/g, '-')}.png`;
    link.href = dataUrl;
    link.click();
  };

  return (
    <div ref={containerRef} className="relative w-full h-full min-h-[540px] rounded-3xl overflow-hidden bg-gradient-to-b from-[#f9f5ed] to-[#fffcf6] border border-[#2b2233]/10 shadow-inner">
      <canvas ref={canvasRef} className="w-full h-full block cursor-grab active:cursor-grabbing" />

      {/* Floating Status & Instruction Banner */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white/85 backdrop-blur-md px-5 py-2 rounded-full border border-white/60 shadow-md text-xs font-semibold text-[#2b2233] flex items-center gap-2 pointer-events-none select-none">
        <span className="w-2 h-2 rounded-full bg-[#ff4e74] inline-block animate-pulse"></span>
        {isBlending ? (
          <span className="text-[#ff4e74] animate-pulse">Cold-extracting with {machine.name}…</span>
        ) : blendComplete ? (
          <span className="text-emerald-700">Your bottle is ready! Drag to inspect 360°</span>
        ) : (
          <span>Pick 2–5 fruits · Drag scene to rotate 3D view</span>
        )}
      </div>

      {/* Control Utility Buttons */}
      <div className="absolute bottom-4 right-4 flex items-center gap-2">
        <button
          onClick={() => setSoundEnabled(!soundEnabled)}
          className="p-3 bg-white/80 hover:bg-white backdrop-blur-md rounded-full shadow-md text-[#2b2233] hover:text-[#ff4e74] transition-all duration-200"
          title={soundEnabled ? 'Mute 3D sound' : 'Enable 3D sound'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        {blendComplete && (
          <>
            <button
              onClick={takeSnapshot}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white/80 hover:bg-white backdrop-blur-md rounded-full shadow-md text-xs font-bold text-[#2b2233] hover:text-[#ff4e74] transition-all duration-200"
              title="Save bottle snapshot"
            >
              <Camera className="w-4 h-4" />
              <span>Snapshot</span>
            </button>

            <button
              onClick={handleInternalReset}
              className="flex items-center gap-1.5 px-4 py-2.5 bg-white/80 hover:bg-white backdrop-blur-md rounded-full shadow-md text-xs font-bold text-[#2b2233] hover:text-[#ff4e74] transition-all duration-200"
              title="Design new blend"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Remix</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
