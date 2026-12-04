'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DungeonBlueprint, Room, ErrorDetail } from '@/types/dungeon';
import { horrorAudio } from '@/utils/horrorAudio';
import { Volume2, VolumeX } from 'lucide-react';

interface DungeonGameProps {
  blueprint: DungeonBlueprint;
  onComplete: () => void;
}

interface KeyShrine {
  position: THREE.Vector3;
  roomIndex: number;
  collected: boolean;
  keyMesh: THREE.Group;
  signMesh: THREE.Mesh;
  light: THREE.PointLight;
}

export default function DungeonGame({ blueprint, onComplete }: DungeonGameProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<PointerLockControls | null>(null);
  const flashlightRef = useRef<THREE.SpotLight | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  
  const [isLocked, setIsLocked] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [keysCollected, setKeysCollected] = useState(0);
  const [nearestShrine, setNearestShrine] = useState<string>('');
  const [jumpScareActive, setJumpScareActive] = useState(false);
  const [jumpScareError, setJumpScareError] = useState<ErrorDetail | null>(null);
  const [showVictoryScreen, setShowVictoryScreen] = useState(false);
  const [allKeysCollected, setAllKeysCollected] = useState(false);
  const [nearExitGate, setNearExitGate] = useState(false);
  
  // Use ref for nearbyKeyIndex instead of state to avoid re-render delays
  const nearbyKeyIndexRef = useRef<number | null>(null);
  const [showKeyPrompt, setShowKeyPrompt] = useState(false);
  
  const pressedKeys = useRef<Set<string>>(new Set());
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const playerPosition = useRef(new THREE.Vector3(0, 1.6, 32));
  
  const keyShinesRef = useRef<KeyShrine[]>([]);
  const hackerGroupRef = useRef<THREE.Group | null>(null);
  const hackerMixerRef = useRef<THREE.AnimationMixer | null>(null);
  const hackerActionRef = useRef<THREE.AnimationAction | null>(null);
  const exitGateRef = useRef<THREE.Group | null>(null);
  const jumpscareRedLightRef = useRef<THREE.PointLight | null>(null);
  const jumpscareWhiteLightRef = useRef<THREE.PointLight | null>(null);
  const jumpscareAudioRef = useRef<HTMLAudioElement | null>(null);
  
  const lastFootstepTime = useRef(0);
  const headBobTime = useRef(0);
  const jumpScareStartTime = useRef(0);
  const lastKeyCollectionTime = useRef(0); // Cooldown for key collection
  
  // Unknown Shadow mechanic refs
  const shadowSpriteRef = useRef<THREE.Sprite | null>(null);
  const shadowActiveRef = useRef(false);
  const shadowSpawnTimeRef = useRef(0);
  const nextShadowSpawnRef = useRef(0);
  const shadowFadingOutRef = useRef(false);
  const shadowFadeOutStartRef = useRef(0);

  // Graveyard dimensions (increased size)
  const GRAVEYARD_SIZE = 80;
  const GRAVEYARD_HALF = 40;
  const PLAY_BOUNDARY = 38;

  /**
   * Create shadow silhouette texture (tall, featureless humanoid)
   */
  const createShadowTexture = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Clear canvas
    ctx.clearRect(0, 0, 256, 512);

    // Create gradient for soft-edged shadow
    const gradient = ctx.createRadialGradient(128, 256, 0, 128, 256, 128);
    gradient.addColorStop(0, 'rgba(10, 10, 15, 0.9)'); // Dark center
    gradient.addColorStop(0.5, 'rgba(10, 10, 15, 0.7)');
    gradient.addColorStop(1, 'rgba(10, 10, 15, 0)'); // Fade to transparent edges

    // Draw humanoid silhouette (head + shoulders + body)
    ctx.fillStyle = gradient;
    
    // Head (ellipse at top)
    ctx.beginPath();
    ctx.ellipse(128, 80, 35, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Shoulders/torso (tapered rectangle)
    ctx.beginPath();
    ctx.moveTo(80, 125); // Left shoulder
    ctx.lineTo(70, 512); // Left bottom
    ctx.lineTo(186, 512); // Right bottom
    ctx.lineTo(176, 125); // Right shoulder
    ctx.closePath();
    ctx.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.transparent = true;
    return texture;
  }, []);

  /**
   * Create dark earthy ground texture
   */
  const createGroundTexture = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Dark dirt base
    ctx.fillStyle = '#1a1410';
    ctx.fillRect(0, 0, 512, 512);

    // Add grass patches
    for (let i = 0; i < 800; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const size = Math.random() * 3 + 1;
      ctx.fillStyle = `rgba(${20 + Math.random() * 15}, ${25 + Math.random() * 20}, ${10 + Math.random() * 10}, 0.6)`;
      ctx.fillRect(x, y, size, size);
    }

    // Add dirt variation
    for (let i = 0; i < 400; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      const size = Math.random() * 5 + 2;
      ctx.fillStyle = `rgba(${10 + Math.random() * 15}, ${8 + Math.random() * 12}, ${5 + Math.random() * 8}, 0.4)`;
      ctx.fillRect(x, y, size, size);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(8, 8);
    return texture;
  }, []);

  /**
   * Create cobblestone path texture
   */
  const createPathTexture = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Dark stone base
    ctx.fillStyle = '#2a2520';
    ctx.fillRect(0, 0, 256, 256);

    // Draw cobblestones
    for (let y = 0; y < 256; y += 32) {
      for (let x = 0; x < 256; x += 32) {
        const offset = (y / 32) % 2 === 0 ? 16 : 0;
        const stoneX = x + offset + Math.random() * 4 - 2;
        const stoneY = y + Math.random() * 4 - 2;
        const size = 28 + Math.random() * 4;
        
        ctx.fillStyle = `rgb(${35 + Math.random() * 20}, ${32 + Math.random() * 18}, ${28 + Math.random() * 15})`;
        ctx.beginPath();
        ctx.arc(stoneX + size/2, stoneY + size/2, size/2, 0, Math.PI * 2);
        ctx.fill();
        
        // Stone cracks
        ctx.strokeStyle = `rgba(0, 0, 0, ${0.3 + Math.random() * 0.3})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(stoneX, stoneY + size/2);
        ctx.lineTo(stoneX + size, stoneY + size/2 + Math.random() * 8 - 4);
        ctx.stroke();
      }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 8);
    return texture;
  }, []);

  /**
   * Create shrine name sign texture
   */
  const createSignTexture = useCallback((roomName: string) => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Dark weathered wood background
    ctx.fillStyle = '#1a0f0a';
    ctx.fillRect(0, 0, 512, 256);

    // Wood grain
    for (let i = 0; i < 20; i++) {
      ctx.strokeStyle = `rgba(${10 + Math.random() * 15}, ${8 + Math.random() * 10}, ${5 + Math.random() * 8}, 0.3)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, Math.random() * 256);
      ctx.lineTo(512, Math.random() * 256);
      ctx.stroke();
    }

    // Text
    ctx.fillStyle = '#d4af37';
    ctx.font = 'bold 48px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(roomName.toUpperCase(), 256, 128);

    return new THREE.CanvasTexture(canvas);
  }, []);

  /**
   * Create graveyard environment
   */
  const createGraveyard = useCallback((scene: THREE.Scene) => {
    // Ground
    const groundTexture = createGroundTexture();
    const groundGeo = new THREE.PlaneGeometry(GRAVEYARD_SIZE, GRAVEYARD_SIZE);
    const groundMat = new THREE.MeshStandardMaterial({ 
      map: groundTexture, 
      roughness: 0.95 
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = 0;
    scene.add(ground);

    // Central cobblestone path (South to North)
    const pathTexture = createPathTexture();
    const pathGeo = new THREE.PlaneGeometry(4, 68);
    const pathMat = new THREE.MeshStandardMaterial({ 
      map: pathTexture, 
      roughness: 0.85 
    });
    const path = new THREE.Mesh(pathGeo, pathMat);
    path.rotation.x = -Math.PI / 2;
    path.position.set(0, 0.01, -2); // Slight elevation to avoid z-fighting
    scene.add(path);

    // Perimeter fence (wrought iron)
    const fenceMat = new THREE.MeshStandardMaterial({ 
      color: 0x1a1a1a, 
      roughness: 0.6,
      metalness: 0.4
    });

    // Fence posts at corners and intervals
    const postGeo = new THREE.BoxGeometry(0.3, 3, 0.3);
    const railGeo = new THREE.BoxGeometry(0.1, 0.1, 1);

    // North fence
    for (let x = -GRAVEYARD_HALF; x <= GRAVEYARD_HALF; x += 4) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(x, 1.5, -GRAVEYARD_HALF);
      scene.add(post);
    }

    // South fence
    for (let x = -GRAVEYARD_HALF; x <= GRAVEYARD_HALF; x += 4) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(x, 1.5, GRAVEYARD_HALF);
      scene.add(post);
    }

    // East fence
    for (let z = -GRAVEYARD_HALF; z <= GRAVEYARD_HALF; z += 4) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(GRAVEYARD_HALF, 1.5, z);
      scene.add(post);
    }

    // West fence
    for (let z = -GRAVEYARD_HALF; z <= GRAVEYARD_HALF; z += 4) {
      const post = new THREE.Mesh(postGeo, fenceMat);
      post.position.set(-GRAVEYARD_HALF, 1.5, z);
      scene.add(post);
    }

    // Stone pillars at corners
    const pillarGeo = new THREE.BoxGeometry(1, 4, 1);
    const pillarMat = new THREE.MeshStandardMaterial({ 
      color: 0x3a3530, 
      roughness: 0.9 
    });

    const corners = [
      [-GRAVEYARD_HALF, -GRAVEYARD_HALF],
      [GRAVEYARD_HALF, -GRAVEYARD_HALF],
      [-GRAVEYARD_HALF, GRAVEYARD_HALF],
      [GRAVEYARD_HALF, GRAVEYARD_HALF]
    ];

    corners.forEach(([x, z]) => {
      const pillar = new THREE.Mesh(pillarGeo, pillarMat);
      pillar.position.set(x, 2, z);
      scene.add(pillar);
    });

    // Dead twisted trees (40 trees, more spread out)
    const trunkMat = new THREE.MeshStandardMaterial({ 
      color: 0x1a1210, 
      roughness: 0.95 
    });
    const branchMat = new THREE.MeshStandardMaterial({ 
      color: 0x0f0a08, 
      roughness: 0.9 
    });

    for (let i = 0; i < 40; i++) {
      let x, z;
      do {
        x = Math.random() * 72 - 36;
        z = Math.random() * 72 - 36;
      } while (
        Math.abs(x) < 5 || // Avoid central path
        (Math.abs(x - 18) < 6 && Math.abs(z - 15) < 6) || // Avoid shrine 1
        (Math.abs(x + 18) < 6 && Math.abs(z - 15) < 6) || // Avoid shrine 0
        (Math.abs(x - 18) < 6 && Math.abs(z + 12) < 6) || // Avoid shrine 3
        (Math.abs(x + 18) < 6 && Math.abs(z + 12) < 6)    // Avoid shrine 2
      );

      // Trunk
      const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 3 + Math.random() * 2, 8);
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.set(x, 2, z);
      trunk.rotation.z = Math.random() * 0.2 - 0.1;
      scene.add(trunk);

      // Twisted branches
      for (let j = 0; j < 4; j++) {
        const branchGeo = new THREE.CylinderGeometry(0.05, 0.1, 1 + Math.random() * 1.5, 6);
        const branch = new THREE.Mesh(branchGeo, branchMat);
        branch.position.set(
          x + Math.random() * 0.4 - 0.2,
          3.5 + Math.random() * 0.5,
          z + Math.random() * 0.4 - 0.2
        );
        branch.rotation.set(
          Math.random() * Math.PI / 3,
          Math.random() * Math.PI * 2,
          Math.random() * Math.PI / 3
        );
        scene.add(branch);
      }
    }

    // Crooked gravestones (30 stones, scattered)
    const stoneMat = new THREE.MeshStandardMaterial({ 
      color: 0x4a4540, 
      roughness: 0.9 
    });

    for (let i = 0; i < 30; i++) {
      let x, z;
      do {
        x = Math.random() * 72 - 36;
        z = Math.random() * 72 - 36;
      } while (
        Math.abs(x) < 5 || // Avoid central path
        (Math.abs(x - 18) < 6 && Math.abs(z - 15) < 6) ||
        (Math.abs(x + 18) < 6 && Math.abs(z - 15) < 6) ||
        (Math.abs(x - 18) < 6 && Math.abs(z + 12) < 6) ||
        (Math.abs(x + 18) < 6 && Math.abs(z + 12) < 6)
      );

      const stoneGeo = new THREE.BoxGeometry(1, 1.5, 0.2);
      const stone = new THREE.Mesh(stoneGeo, stoneMat);
      stone.position.set(x, 0.75, z);
      stone.rotation.y = Math.random() * Math.PI * 2;
      stone.rotation.z = (Math.random() * 0.3 - 0.15) + (Math.random() > 0.7 ? 0.4 : 0); // Some very crooked
      scene.add(stone);
    }

    // Vintage streetlamps along path (6 lamps for larger area)
    const lampPostMat = new THREE.MeshStandardMaterial({ 
      color: 0x2a2520, 
      roughness: 0.7 
    });

    for (let i = 0; i < 6; i++) {
      const z = 28 - i * 11;
      
      // Lamp post
      const postGeo = new THREE.CylinderGeometry(0.1, 0.12, 4, 8);
      const post = new THREE.Mesh(postGeo, lampPostMat);
      post.position.set(3, 2, z);
      scene.add(post);

      // Lamp housing
      const housingGeo = new THREE.BoxGeometry(0.4, 0.6, 0.4);
      const housing = new THREE.Mesh(housingGeo, lampPostMat);
      housing.position.set(3, 4.3, z);
      scene.add(housing);

      // Dim flickering light
      const lampLight = new THREE.PointLight(0xffbb66, 1.2, 12);
      lampLight.position.set(3, 4, z);
      scene.add(lampLight);

      // Flicker animation
      const baseIntensity = 1.2;
      setInterval(() => {
        if (Math.random() > 0.6) {
          lampLight.intensity = baseIntensity * (0.6 + Math.random() * 0.4);
        } else {
          lampLight.intensity = baseIntensity;
        }
      }, 200 + Math.random() * 100);
    }

  }, [createGroundTexture, createPathTexture]);

  /**
   * Trigger sunrise victory sequence
   */
  const triggerVictory = useCallback(() => {
    if (!sceneRef.current || !exitGateRef.current || !cameraRef.current) return;

    const scene = sceneRef.current;
    const camera = cameraRef.current;

    // Play victory chime
    horrorAudio.playVictoryChime();

    // Animate gates opening
    const leftDoor = exitGateRef.current.children[0];
    const rightDoor = exitGateRef.current.children[1];

    const openDuration = 2000;
    const startTime = Date.now();

    const animateGates = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / openDuration, 1);

      if (leftDoor) leftDoor.position.x = -1.5 - progress * 2;
      if (rightDoor) rightDoor.position.x = 1.5 + progress * 2;

      if (progress < 1) {
        requestAnimationFrame(animateGates);
      }
    };
    animateGates();

    // Create directional sun light (initially off)
    const sunLight = new THREE.DirectionalLight(0xfff5e6, 0);
    sunLight.position.set(50, 50, -100); // From the horizon
    scene.add(sunLight);

    // Create ambient sunrise light
    const ambientSunrise = new THREE.AmbientLight(0xffffff, 0);
    scene.add(ambientSunrise);

    // Transition to beautiful sunrise (5 seconds for smooth, pleasant transition)
    const transitionDuration = 5000;
    
    // Color progression: deep night -> deep blue -> pink/orange -> warm golden
    const nightColor = new THREE.Color(0x05070a);
    const earlyDawnColor = new THREE.Color(0x1a2a4a); // Deep blue
    const sunrisePinkColor = new THREE.Color(0xff6b4a); // Pink-orange
    const fullSunriseColor = new THREE.Color(0xffd89b); // Warm golden
    
    // Fog color progression
    const nightFogColor = new THREE.Color(0x05070a);
    const dawnFogColor = new THREE.Color(0x4a5a7a);
    const sunriseFogColor = new THREE.Color(0xffc8a0);
    const clearFogColor = new THREE.Color(0xfff5e6);

    const transitionStart = Date.now();
    const transitionScene = () => {
      const elapsed = Date.now() - transitionStart;
      const progress = Math.min(elapsed / transitionDuration, 1);

      // Smooth easing function (ease-in-out cubic)
      const easeProgress = progress < 0.5
        ? 4 * progress * progress * progress
        : 1 - Math.pow(-2 * progress + 2, 3) / 2;

      // Multi-stage color transition
      let currentBgColor;
      let currentFogColor;
      
      if (easeProgress < 0.3) {
        // Stage 1: Night -> Early dawn (0% to 30%)
        const stage1Progress = easeProgress / 0.3;
        currentBgColor = nightColor.clone().lerp(earlyDawnColor, stage1Progress);
        currentFogColor = nightFogColor.clone().lerp(dawnFogColor, stage1Progress);
      } else if (easeProgress < 0.6) {
        // Stage 2: Early dawn -> Sunrise pink (30% to 60%)
        const stage2Progress = (easeProgress - 0.3) / 0.3;
        currentBgColor = earlyDawnColor.clone().lerp(sunrisePinkColor, stage2Progress);
        currentFogColor = dawnFogColor.clone().lerp(sunriseFogColor, stage2Progress);
      } else {
        // Stage 3: Sunrise pink -> Full golden sunrise (60% to 100%)
        const stage3Progress = (easeProgress - 0.6) / 0.4;
        currentBgColor = sunrisePinkColor.clone().lerp(fullSunriseColor, stage3Progress);
        currentFogColor = sunriseFogColor.clone().lerp(clearFogColor, stage3Progress);
      }

      scene.background = currentBgColor;
      
      if (scene.fog && scene.fog instanceof THREE.FogExp2) {
        scene.fog.color = currentFogColor;
        // Gradually clear the fog
        scene.fog.density = 0.048 * (1 - easeProgress * 0.85);
      }

      // Gradually increase sunlight intensity
      sunLight.intensity = easeProgress * 2.5;
      ambientSunrise.intensity = easeProgress * 0.8;

      // Update sun color (cool white -> warm golden)
      const coolSunColor = new THREE.Color(0xffffff);
      const warmSunColor = new THREE.Color(0xfff5e6);
      sunLight.color = coolSunColor.clone().lerp(warmSunColor, easeProgress);

      if (progress < 1) {
        requestAnimationFrame(transitionScene);
      } else {
        // Sunrise complete - show victory screen
        controlsRef.current?.unlock();
        setShowVictoryScreen(true);
      }
    };
    transitionScene();

  }, []);

  /**
   * Create audit shrine with hidden key behind structure
   */
  const createAuditShrine = useCallback((scene: THREE.Scene, position: THREE.Vector3, roomIndex: number, room: Room) => {
    // ALL keys are yellow/golden - no visual hint about pass/fail status
    const keyColor = 0xd4af37; // Always golden yellow

    // Create hiding structure based on room index
    const structureMat = new THREE.MeshStandardMaterial({ 
      color: 0x2a2520, 
      roughness: 0.9 
    });

    if (roomIndex === 0) {
      // Shrine 0: Stone wall ruins with key behind it
      const wallGeo = new THREE.BoxGeometry(3, 2.5, 0.4);
      const wall = new THREE.Mesh(wallGeo, structureMat);
      wall.position.set(position.x, 1.25, position.z - 1);
      scene.add(wall);

      // Crumbled sections
      const rubbleGeo = new THREE.BoxGeometry(0.6, 0.4, 0.5);
      for (let i = 0; i < 3; i++) {
        const rubble = new THREE.Mesh(rubbleGeo, structureMat);
        rubble.position.set(
          position.x - 1.5 + i * 1.5,
          0.2,
          position.z - 0.8
        );
        rubble.rotation.set(Math.random() * 0.3, Math.random() * Math.PI, Math.random() * 0.3);
        scene.add(rubble);
      }
    } else if (roomIndex === 1) {
      // Shrine 1: Dense bush cluster
      const bushMat = new THREE.MeshStandardMaterial({ 
        color: 0x1a2410, 
        roughness: 0.95 
      });
      
      for (let i = 0; i < 5; i++) {
        const bushGeo = new THREE.SphereGeometry(0.6 + Math.random() * 0.4, 8, 8);
        const bush = new THREE.Mesh(bushGeo, bushMat);
        bush.position.set(
          position.x + (Math.random() - 0.5) * 2,
          0.4,
          position.z + (Math.random() - 0.5) * 2
        );
        bush.scale.y = 0.6 + Math.random() * 0.3;
        scene.add(bush);
      }
    } else if (roomIndex === 2) {
      // Shrine 2: Old crypt entrance with stone pillars
      const pillarGeo = new THREE.BoxGeometry(0.5, 2.5, 0.5);
      
      const leftPillar = new THREE.Mesh(pillarGeo, structureMat);
      leftPillar.position.set(position.x - 1.2, 1.25, position.z);
      scene.add(leftPillar);

      const rightPillar = new THREE.Mesh(pillarGeo, structureMat);
      rightPillar.position.set(position.x + 1.2, 1.25, position.z);
      scene.add(rightPillar);

      // Archway top
      const archGeo = new THREE.BoxGeometry(3, 0.4, 0.5);
      const arch = new THREE.Mesh(archGeo, structureMat);
      arch.position.set(position.x, 2.5, position.z);
      scene.add(arch);
    } else {
      // Shrine 3: Broken wooden fence with posts
      const postGeo = new THREE.BoxGeometry(0.3, 1.8, 0.3);
      const fenceMat = new THREE.MeshStandardMaterial({ 
        color: 0x3a2a1a, 
        roughness: 0.9 
      });

      for (let i = -1; i <= 1; i++) {
        const post = new THREE.Mesh(postGeo, fenceMat);
        post.position.set(position.x + i * 1.2, 0.9, position.z - 1);
        post.rotation.z = (Math.random() - 0.5) * 0.4;
        scene.add(post);
      }

      // Horizontal fence boards
      const boardGeo = new THREE.BoxGeometry(3, 0.15, 0.1);
      const board = new THREE.Mesh(boardGeo, fenceMat);
      board.position.set(position.x, 1.2, position.z - 1);
      scene.add(board);
    }

    // Shrine name sign above structure (positioned higher and more visible)
    const signTexture = createSignTexture(room.name);
    const signGeo = new THREE.PlaneGeometry(3.5, 1.5);
    const signMat = new THREE.MeshBasicMaterial({ 
      map: signTexture, 
      transparent: true 
    });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.copy(position);
    sign.position.y = 4;
    scene.add(sign);

    // Key placed on ground behind/within structure (NOT floating)
    const keyGroup = new THREE.Group();
    
    // Key shaft
    const shaftGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 8);
    const keyMat = new THREE.MeshStandardMaterial({ 
      color: keyColor, 
      emissive: keyColor,
      emissiveIntensity: 0.7,
      metalness: 0.8,
      roughness: 0.2
    });
    const shaft = new THREE.Mesh(shaftGeo, keyMat);
    shaft.rotation.z = Math.PI / 2;
    keyGroup.add(shaft);

    // Key head (bow)
    const headGeo = new THREE.TorusGeometry(0.2, 0.05, 8, 16);
    const head = new THREE.Mesh(headGeo, keyMat);
    head.position.x = -0.5;
    keyGroup.add(head);

    // Key teeth
    const toothGeo = new THREE.BoxGeometry(0.15, 0.08, 0.05);
    const tooth1 = new THREE.Mesh(toothGeo, keyMat);
    tooth1.position.set(0.5, -0.08, 0);
    keyGroup.add(tooth1);

    const tooth2 = new THREE.Mesh(toothGeo, keyMat);
    tooth2.position.set(0.35, -0.08, 0);
    keyGroup.add(tooth2);

    // Position key on ground behind structure
    keyGroup.position.copy(position);
    keyGroup.position.y = 0.5; // Ground level, not floating
    keyGroup.rotation.y = Math.random() * Math.PI * 2; // Random orientation
    scene.add(keyGroup);

    // Dedicated point light for key (always golden glow)
    const keyLight = new THREE.PointLight(keyColor, 2.5, 10);
    keyLight.position.copy(position);
    keyLight.position.y = 0.5;
    scene.add(keyLight);

    keyShinesRef.current.push({
      position: position.clone(),
      roomIndex,
      collected: false,
      keyMesh: keyGroup,
      signMesh: sign,
      light: keyLight
    });

  }, [createSignTexture]);

  /**
   * Load & normalize /models/hacker.glb for 3D jumpscare
   */
  const create3DHacker = useCallback((scene: THREE.Scene) => {
    const loader = new GLTFLoader();
    
    loader.load(
      '/models/hacker.glb',
      (gltf) => {
        const hackerModel = gltf.scene;
        
        // Compute bounding box to auto-normalize scale
        const box = new THREE.Box3().setFromObject(hackerModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        
        // Target height: 1.8 units total
        const targetHeight = 1.8;
        const scaleFactor = targetHeight / size.y;
        hackerModel.scale.multiplyScalar(scaleFactor);
        
        // Recalculate box after scaling
        box.setFromObject(hackerModel);
        
        // Position model so feet are at y=0, centered at x=0, z=0
        hackerModel.position.set(0, -box.min.y, 0);
        
        // Disable frustum culling on all meshes to prevent clipping when close to camera
        hackerModel.traverse((child) => {
          if (child instanceof THREE.Mesh || child instanceof THREE.SkinnedMesh) {
            child.frustumCulled = false;
          }
        });
        
        // Wrap in a group for easier positioning during jumpscare
        const hackerGroup = new THREE.Group();
        hackerGroup.add(hackerModel);
        hackerGroup.visible = false;
        
        scene.add(hackerGroup);
        hackerGroupRef.current = hackerGroup;
        
        // Set up animation mixer if animations exist
        if (gltf.animations && gltf.animations.length > 0) {
          const mixer = new THREE.AnimationMixer(hackerModel);
          const clip = gltf.animations[0]; // Use first animation clip
          const action = mixer.clipAction(clip);
          
          // Loop infinitely with aggressive speed for frantic zombie walk
          action.setLoop(THREE.LoopRepeat, Infinity);
          action.timeScale = 1.4; // Aggressive, frantic speed
          
          hackerMixerRef.current = mixer;
          hackerActionRef.current = action;
        }
      },
      undefined,
      (error) => {
        console.error('Error loading hacker.glb:', error);
        // Fallback: create a simple placeholder if model fails to load
        const fallbackGroup = new THREE.Group();
        const boxGeo = new THREE.BoxGeometry(1, 1.8, 0.6);
        const boxMat = new THREE.MeshStandardMaterial({ color: 0x000000 });
        const box = new THREE.Mesh(boxGeo, boxMat);
        box.position.y = 0.9; // Center vertically
        fallbackGroup.add(box);
        fallbackGroup.visible = false;
        scene.add(fallbackGroup);
        hackerGroupRef.current = fallbackGroup;
      }
    );
  }, []);

  /**
   * Create exit gate
   */
  const createExitGate = useCallback((scene: THREE.Scene) => {
    const gateGroup = new THREE.Group();

    // Iron gate doors
    const doorMat = new THREE.MeshStandardMaterial({ 
      color: 0x1a1a1a, 
      roughness: 0.6,
      metalness: 0.5
    });

    const leftDoorGeo = new THREE.BoxGeometry(2, 4, 0.2);
    const leftDoor = new THREE.Mesh(leftDoorGeo, doorMat);
    leftDoor.position.set(-1.5, 2, 0);
    gateGroup.add(leftDoor);

    const rightDoor = leftDoor.clone();
    rightDoor.position.set(1.5, 2, 0);
    gateGroup.add(rightDoor);

    // Gate posts
    const postGeo = new THREE.BoxGeometry(0.5, 5, 0.5);
    const postMat = new THREE.MeshStandardMaterial({ 
      color: 0x2a2520, 
      roughness: 0.8 
    });

    const leftPost = new THREE.Mesh(postGeo, postMat);
    leftPost.position.set(-2.75, 2.5, 0);
    gateGroup.add(leftPost);

    const rightPost = leftPost.clone();
    rightPost.position.set(2.75, 2.5, 0);
    gateGroup.add(rightPost);

    // EXIT GATE sign
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#1a0f0a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#00ff00';
    ctx.font = 'bold 48px serif';
    ctx.textAlign = 'center';
    ctx.fillText('EXIT GATE', 256, 70);

    const signTexture = new THREE.CanvasTexture(signCanvas);
    const signGeo = new THREE.PlaneGeometry(4, 1);
    const signMat = new THREE.MeshBasicMaterial({ map: signTexture });
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(0, 5, 0);
    gateGroup.add(sign);

    // Position at north end (adjusted for larger graveyard)
    gateGroup.position.set(0, 0, -34);
    scene.add(gateGroup);

    exitGateRef.current = gateGroup;
  }, []);

  /**
   * Initialize Three.js scene
   */
  useEffect(() => {
    if (!containerRef.current) return;

    // Scene setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05070a, 0.048);
    scene.background = new THREE.Color(0x05070a);
    sceneRef.current = scene;

    // Dark midnight lighting
    const hemisphereLight = new THREE.HemisphereLight(0x445577, 0x111111, 0.55);
    scene.add(hemisphereLight);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.1,
      100
    );
    camera.position.copy(playerPosition.current);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Pointer lock controls
    const controls = new PointerLockControls(camera, renderer.domElement);
    controlsRef.current = controls;

    controls.addEventListener('lock', () => {
      setIsLocked(true);
      horrorAudio.start();
    });

    controls.addEventListener('unlock', () => {
      setIsLocked(false);
    });

    // Camera-attached spotlight flashlight
    const flashlight = new THREE.SpotLight(0xffffdd, 5, 40, Math.PI / 5, 0.6, 1.2);
    flashlight.position.set(0, 0, 0);

    const flashlightTarget = new THREE.Object3D();
    flashlightTarget.position.set(0, 0, -6);

    camera.add(flashlight);
    camera.add(flashlightTarget);
    flashlight.target = flashlightTarget;

    scene.add(camera);
    flashlightRef.current = flashlight;

    // Build graveyard
    createGraveyard(scene);

    // Create 4 audit shrines (spread further apart in larger graveyard)
    const shrinePositions = [
      new THREE.Vector3(-18, 0, 15),  // Room 0 (Security Headers) - Northwest
      new THREE.Vector3(18, 0, 15),   // Room 1 (Broken Links) - Northeast
      new THREE.Vector3(-18, 0, -12),  // Room 2 (Accessibility) - Southwest
      new THREE.Vector3(18, 0, -12)    // Room 3 (Performance) - Southeast
    ];

    // CRITICAL: Clear any existing keys from previous renders
    keyShinesRef.current = [];

    // Only create shrines for the first 4 rooms
    for (let index = 0; index < Math.min(4, blueprint.rooms.length); index++) {
      const room = blueprint.rooms[index];
      createAuditShrine(scene, shrinePositions[index], index, room);
    }

    create3DHacker(scene);
    createExitGate(scene);

    // Create unknown shadow sprite (initially hidden)
    const shadowTexture = createShadowTexture();
    const shadowMaterial = new THREE.SpriteMaterial({
      map: shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0, // Start invisible
      color: 0x0a0a0f
    });
    const shadowSprite = new THREE.Sprite(shadowMaterial);
    shadowSprite.scale.set(1.5, 2.1, 1); // Tall humanoid silhouette
    shadowSprite.visible = false;
    scene.add(shadowSprite);
    shadowSpriteRef.current = shadowSprite;

    // Initialize first shadow spawn time (10-18 seconds after start)
    nextShadowSpawnRef.current = performance.now() + (10000 + Math.random() * 8000);

    // Handle window resize
    const handleResize = () => {
      if (!camera || !renderer) return;
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);

      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }

      // Clean up animation mixer
      if (hackerActionRef.current) {
        hackerActionRef.current.stop();
      }
      if (hackerMixerRef.current) {
        hackerMixerRef.current.stopAllAction();
      }

      if (renderer) {
        renderer.dispose();
        containerRef.current?.removeChild(renderer.domElement);
      }

      horrorAudio.stop();
    };
  }, [blueprint, createShadowTexture, createGraveyard, createAuditShrine, create3DHacker, createExitGate]);

  /**
   * Keyboard controls
   */
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      pressedKeys.current.add(e.code);

      // C key for collecting keys or opening exit gate
      if (e.code === 'KeyC') {
        // Cooldown check: prevent spamming C key (500ms cooldown)
        const now = performance.now();
        if (now - lastKeyCollectionTime.current < 500) {
          return;
        }
        
        // Check for nearby uncollected key using REF (not state)
        const keyIndex = nearbyKeyIndexRef.current;
        
        if (keyIndex !== null) {
          const shrine = keyShinesRef.current[keyIndex];
          
          // Validation 1: Is shrine valid?
          if (!shrine) {
            nearbyKeyIndexRef.current = null;
            setShowKeyPrompt(false);
            return;
          }
          
          // Validation 2: Is key already collected? (DOUBLE CHECK)
          if (shrine.collected) {
            nearbyKeyIndexRef.current = null;
            setShowKeyPrompt(false);
            return;
          }
          
          const room = blueprint.rooms[shrine.roomIndex];
          
          // Set cooldown timestamp FIRST (before anything else)
          lastKeyCollectionTime.current = now;
          
          // Mark as collected IMMEDIATELY (atomic operation)
          shrine.collected = true;
          
          // Hide visuals IMMEDIATELY
          shrine.keyMesh.visible = false;
          shrine.light.visible = false;
          
          // Clear ref and state IMMEDIATELY
          nearbyKeyIndexRef.current = null;
          setShowKeyPrompt(false);
          
          // Increment counter
          const newCount = keysCollected + 1;
          setKeysCollected(newCount);
          
          if (newCount === 4) {
            setAllKeysCollected(true);
          }
          
          if (room.pass_status === 'failed') {
            // CURSED KEY - Trigger jumpscare AFTER counting
            setJumpScareActive(true);
            setJumpScareError(room.errors[0] || {
              severity: 'critical',
              message: `${room.name} has vulnerabilities`,
              element: 'N/A',
              context: `Shrine status: ${room.pass_status}`,
              code_fix: {
                title: 'Fix Required',
                description: `Review ${room.name} issues`,
                code: '// See full audit report for details',
                file: 'audit_results.json',
                priority: 'critical'
              }
            });
            
            controlsRef.current?.unlock();
            
            // Play scream audio file
            if (!jumpscareAudioRef.current) {
              jumpscareAudioRef.current = new Audio('/audio/scream.mp3');
            }
            jumpscareAudioRef.current.currentTime = 0;
            jumpscareAudioRef.current.play().catch(err => console.error('Scream audio error:', err));
          } else {
            // CLEAN KEY - Play chime sound
            horrorAudio.playFootstep();
          }
        }
        
        // Check for exit gate with all keys
        if (allKeysCollected && nearExitGate && !jumpScareActive) {
          triggerVictory();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeys.current.delete(e.code);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [keysCollected, allKeysCollected, nearExitGate, jumpScareActive, blueprint, triggerVictory]);

  /**
   * Animation loop
   */
  useEffect(() => {
    if (!sceneRef.current || !cameraRef.current || !rendererRef.current || !controlsRef.current) return;

    const scene = sceneRef.current;
    const camera = cameraRef.current;
    const renderer = rendererRef.current;
    const controls = controlsRef.current;

    let prevTime = performance.now();

    const animate = () => {
      animationFrameRef.current = requestAnimationFrame(animate);

      const time = performance.now();
      const delta = (time - prevTime) / 1000;
      prevTime = time;

      // Handle jumpscare sequence (5-second dramatic sequence)
      if (jumpScareActive) {
        if (jumpScareStartTime.current === 0) {
          jumpScareStartTime.current = time;

          // Clear fog
          scene.fog = null;

          // Freeze player controls (already unlocked in keydown handler)

          if (hackerGroupRef.current && cameraRef.current) {
            // Attach hacker model to camera
            hackerGroupRef.current.visible = true;
            camera.add(hackerGroupRef.current);
            
            // Position wrapper group so face/head is at eye level (y ≈ 0.1)
            // Model is 1.8 units tall with feet at y=0, so head is at y≈1.6
            // Setting y = -1.45 puts head at y≈0.15, perfectly centered
            hackerGroupRef.current.position.set(0, -1.45, -3.2); // Starting position (looming)

            // Trigger animation if available
            if (hackerActionRef.current) {
              hackerActionRef.current.reset().play();
            }

            // Create harsh red point light (dramatically lights face/hood)
            const redLight = new THREE.PointLight(0xff0000, 8, 6);
            redLight.position.set(0, 0.15, -0.6);
            camera.add(redLight);
            jumpscareRedLightRef.current = redLight;

            // Create flickering white point light
            const whiteLight = new THREE.PointLight(0xffffff, 3, 5);
            whiteLight.position.set(0, 0.15, -0.6);
            camera.add(whiteLight);
            jumpscareWhiteLightRef.current = whiteLight;
          }
        }

        const jumpScareElapsed = time - jumpScareStartTime.current;
        const jumpScareProgress = Math.min(jumpScareElapsed / 5000, 1);

        // Update animation mixer with clamped delta
        const clampedDelta = Math.min(delta, 0.1);
        if (hackerMixerRef.current) {
          hackerMixerRef.current.update(clampedDelta);
        }

        if (hackerGroupRef.current) {
          // Violent lunge forward from z = -3.2 (walking in dark) to z = -1.35 (face filling screen)
          const startZ = -3.2;
          const endZ = -1.35;
          hackerGroupRef.current.position.z = startZ + (endZ - startZ) * jumpScareProgress;

          // Erratic head/body jitter (slight random rotation)
          const jitterIntensity = 0.08;
          hackerGroupRef.current.rotation.x = (Math.random() - 0.5) * jitterIntensity;
          hackerGroupRef.current.rotation.y = (Math.random() - 0.5) * jitterIntensity;
          hackerGroupRef.current.rotation.z = (Math.random() - 0.5) * jitterIntensity * 0.5;

          // Rapid camera shake
          const shakeIntensity = 0.12 * (1 - jumpScareProgress * 0.3); // Gradually reduce
          const originalY = playerPosition.current.y;
          camera.position.x = playerPosition.current.x + (Math.random() - 0.5) * shakeIntensity;
          camera.position.y = originalY + (Math.random() - 0.5) * shakeIntensity;
          camera.position.z = playerPosition.current.z + (Math.random() - 0.5) * shakeIntensity * 0.5;

          // Flickering white light (random intensity)
          if (jumpscareWhiteLightRef.current) {
            jumpscareWhiteLightRef.current.intensity = 2 + Math.random() * 2;
          }

          // Red/black strobe flashes
          if (Math.random() > 0.4) {
            const strobeColor = Math.random() > 0.5 ? 0x000000 : 0x440000;
            scene.background = new THREE.Color(strobeColor);
          }
        }

        // After 5 seconds, exit jumpscare and show ExorcismReport
        if (jumpScareElapsed >= 5000) {
          setJumpScareActive(false);
          jumpScareStartTime.current = 0;

          // Stop animation
          if (hackerActionRef.current) {
            hackerActionRef.current.stop();
          }
          if (hackerMixerRef.current) {
            hackerMixerRef.current.stopAllAction();
          }

          // Remove hacker model from camera
          if (hackerGroupRef.current && camera) {
            camera.remove(hackerGroupRef.current);
            hackerGroupRef.current.visible = false;
            hackerGroupRef.current.rotation.set(0, 0, 0); // Reset rotation
          }

          // Remove jumpscare lights
          if (jumpscareRedLightRef.current && camera) {
            camera.remove(jumpscareRedLightRef.current);
            jumpscareRedLightRef.current = null;
          }
          if (jumpscareWhiteLightRef.current && camera) {
            camera.remove(jumpscareWhiteLightRef.current);
            jumpscareWhiteLightRef.current = null;
          }

          // Restore fog and background
          scene.fog = new THREE.FogExp2(0x05070a, 0.048);
          scene.background = new THREE.Color(0x05070a);

          // Reset camera position to player position
          camera.position.copy(playerPosition.current);

          // Transition to ExorcismReport (release pointer lock already done)
          onComplete();
        }

        renderer.render(scene, camera);
        return;
      }

      // Skip movement if victory screen is showing
      if (showVictoryScreen) {
        renderer.render(scene, camera);
        return;
      }

      // === UNKNOWN SHADOW MECHANIC ===
      if (controls.isLocked && !jumpScareActive && !showVictoryScreen && shadowSpriteRef.current) {
        const shadow = shadowSpriteRef.current;
        const material = shadow.material as THREE.SpriteMaterial;

        // Check if it's time to spawn a new shadow
        if (!shadowActiveRef.current && !shadowFadingOutRef.current && time >= nextShadowSpawnRef.current) {
          // Spawn shadow behind player (120° to 240° off camera forward)
          const camera2D = new THREE.Vector3();
          camera.getWorldDirection(camera2D);
          camera2D.y = 0;
          camera2D.normalize();

          // Random angle between 120° and 240° (behind player)
          const angleOffset = (120 + Math.random() * 120) * (Math.PI / 180);
          const spawnAngle = Math.atan2(camera2D.x, camera2D.z) + angleOffset;

          // Random distance (9 to 14 units behind)
          const spawnDistance = 9 + Math.random() * 5;

          // Calculate spawn position
          let spawnX = playerPosition.current.x + Math.sin(spawnAngle) * spawnDistance;
          let spawnZ = playerPosition.current.z + Math.cos(spawnAngle) * spawnDistance;

          // Clamp to graveyard bounds
          spawnX = Math.max(-PLAY_BOUNDARY, Math.min(PLAY_BOUNDARY, spawnX));
          spawnZ = Math.max(-PLAY_BOUNDARY, Math.min(PLAY_BOUNDARY, spawnZ));

          shadow.position.set(spawnX, 1.05, spawnZ); // Ground level (y = 1.05 for half-height)
          shadow.visible = true;
          shadowActiveRef.current = true;
          shadowSpawnTimeRef.current = time;

          // Fade in opacity to 0.65 over 400ms
          material.opacity = 0;

          // Dip flashlight intensity briefly
          if (flashlightRef.current) {
            const originalIntensity = flashlightRef.current.intensity;
            flashlightRef.current.intensity = originalIntensity * 0.85;
            setTimeout(() => {
              if (flashlightRef.current) {
                flashlightRef.current.intensity = originalIntensity;
              }
            }, 300);
          }
        }

        // Animate active shadow
        if (shadowActiveRef.current && !shadowFadingOutRef.current) {
          const shadowElapsed = time - shadowSpawnTimeRef.current;

          // Fade in opacity (0 -> 0.65 over first 400ms)
          if (shadowElapsed < 400) {
            material.opacity = (shadowElapsed / 400) * 0.65;
          } else {
            material.opacity = 0.65;
          }

          // Glide sideways slowly (perpendicular to player)
          const driftSpeed = 0.4; // units per second
          const driftDirection = new THREE.Vector3();
          camera.getWorldDirection(driftDirection);
          driftDirection.y = 0;
          driftDirection.normalize();

          // Perpendicular drift (rotate 90 degrees)
          const perpendicular = new THREE.Vector3(-driftDirection.z, 0, driftDirection.x);
          shadow.position.add(perpendicular.multiplyScalar(driftSpeed * delta));

          // Check if player is looking at shadow (dot product test)
          const toShadow = new THREE.Vector3().subVectors(shadow.position, playerPosition.current);
          toShadow.y = 0;
          toShadow.normalize();

          const cameraForward = new THREE.Vector3();
          camera.getWorldDirection(cameraForward);
          cameraForward.y = 0;
          cameraForward.normalize();

          const dotProduct = cameraForward.dot(toShadow);

          // Player spotted shadow (dot > 0.72 means facing it)
          if (dotProduct > 0.72) {
            // Hold visible for 350ms, then start fade out
            if (shadowElapsed < 350) {
              // Still in hold phase, do nothing
            } else if (!shadowFadingOutRef.current) {
              shadowFadingOutRef.current = true;
              shadowFadeOutStartRef.current = time;
            }
          }

          // Automatic fade out after 4.5 seconds if not spotted
          if (shadowElapsed >= 4500 && !shadowFadingOutRef.current) {
            shadowFadingOutRef.current = true;
            shadowFadeOutStartRef.current = time;
          }
        }

        // Handle fade out
        if (shadowFadingOutRef.current) {
          const fadeElapsed = time - shadowFadeOutStartRef.current;
          const fadeProgress = Math.min(fadeElapsed / 250, 1); // 250ms fade out

          material.opacity = 0.65 * (1 - fadeProgress);

          // Dart sideways during fade out
          const dartSpeed = 3.0; // units per second
          const dartDirection = new THREE.Vector3();
          camera.getWorldDirection(dartDirection);
          dartDirection.y = 0;
          dartDirection.normalize();
          const perpendicular = new THREE.Vector3(-dartDirection.z, 0, dartDirection.x);
          shadow.position.add(perpendicular.multiplyScalar(dartSpeed * delta * (Math.random() > 0.5 ? 1 : -1)));

          // Fade complete - reset shadow
          if (fadeProgress >= 1) {
            shadow.visible = false;
            shadowActiveRef.current = false;
            shadowFadingOutRef.current = false;
            material.opacity = 0;

            // Schedule next shadow spawn (10-18 seconds)
            nextShadowSpawnRef.current = time + (10000 + Math.random() * 8000);
          }
        }
      } else {
        // Hide shadow during jumpscare or victory
        if (shadowSpriteRef.current) {
          shadowSpriteRef.current.visible = false;
          shadowActiveRef.current = false;
          shadowFadingOutRef.current = false;
        }
      }

      // Player movement (WASD)
      const moveSpeed = 8.0;
      const turnSpeed = 1.5;

      velocity.current.set(0, 0, 0);

      if (controls.isLocked) {
        const forward = pressedKeys.current.has('KeyW') || pressedKeys.current.has('ArrowUp');
        const backward = pressedKeys.current.has('KeyS') || pressedKeys.current.has('ArrowDown');
        const left = pressedKeys.current.has('KeyA');
        const right = pressedKeys.current.has('KeyD');
        const turnLeft = pressedKeys.current.has('KeyQ') || pressedKeys.current.has('ArrowLeft');
        const turnRight = pressedKeys.current.has('KeyE') || pressedKeys.current.has('ArrowRight');

        // Keyboard turning (Q/E)
        if (turnLeft) {
          camera.rotation.y += turnSpeed * delta;
        }
        if (turnRight) {
          camera.rotation.y -= turnSpeed * delta;
        }

        // Movement direction
        direction.current.set(0, 0, 0);
        if (forward) direction.current.z -= 1;
        if (backward) direction.current.z += 1;
        if (left) direction.current.x -= 1;
        if (right) direction.current.x += 1;

        if (direction.current.length() > 0) {
          direction.current.normalize();

          // Transform direction to camera space
          const cameraDirection = new THREE.Vector3();
          camera.getWorldDirection(cameraDirection);
          cameraDirection.y = 0;
          cameraDirection.normalize();

          const cameraRight = new THREE.Vector3();
          cameraRight.crossVectors(cameraDirection, new THREE.Vector3(0, 1, 0));
          cameraRight.normalize();

          velocity.current.addScaledVector(cameraDirection, -direction.current.z * moveSpeed * delta);
          velocity.current.addScaledVector(cameraRight, direction.current.x * moveSpeed * delta);

          // Footstep audio
          if (time - lastFootstepTime.current > 400) {
            horrorAudio.playFootstep();
            lastFootstepTime.current = time;
          }

          // Head bob
          headBobTime.current += delta * 8;
          camera.position.y = playerPosition.current.y + Math.sin(headBobTime.current) * 0.05;
        } else {
          camera.position.y = playerPosition.current.y;
        }
      }

      // Apply movement with boundary clamping
      const oldX = playerPosition.current.x;
      const oldZ = playerPosition.current.z;

      playerPosition.current.x += velocity.current.x;
      playerPosition.current.z += velocity.current.z;

      // Clamp to graveyard boundaries
      playerPosition.current.x = Math.max(-PLAY_BOUNDARY, Math.min(PLAY_BOUNDARY, playerPosition.current.x));
      playerPosition.current.z = Math.max(-PLAY_BOUNDARY, Math.min(PLAY_BOUNDARY, playerPosition.current.z));

      camera.position.x = playerPosition.current.x;
      camera.position.z = playerPosition.current.z;

      // Check proximity to key shrines
      let closestKeyIndex: number | null = null;
      let closestKeyDist = Infinity;
      let closestShrineName = '';

      keyShinesRef.current.forEach((shrine, index) => {
        // CRITICAL: Check shrine.collected from ref (immediate) not state (delayed)
        if (shrine.collected) {
          // Skip collected keys - don't show them or animate them
          return;
        }

        const dist = playerPosition.current.distanceTo(shrine.position);
        
        if (dist < 3.0 && dist < closestKeyDist) {
          closestKeyIndex = index;
          closestKeyDist = dist;
          closestShrineName = blueprint.rooms[shrine.roomIndex].name;
        }

        // Animate key rotation (no bobbing since keys are on ground)
        if (!shrine.collected) {
          shrine.keyMesh.rotation.y += delta * 0.8;
        }
      });

      // Update ref immediately (synchronous)
      nearbyKeyIndexRef.current = closestKeyIndex;
      
      // Update UI state for prompt display
      setShowKeyPrompt(closestKeyIndex !== null);
      setNearestShrine(closestShrineName);

      // Check proximity to exit gate
      if (exitGateRef.current && allKeysCollected) {
        const gatePos = new THREE.Vector3(0, 0, -34);
        const distToGate = playerPosition.current.distanceTo(gatePos);
        setNearExitGate(distToGate < 4.0);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [jumpScareActive, showVictoryScreen, allKeysCollected, blueprint, onComplete, triggerVictory]);

  /**
   * Toggle mute
   */
  const toggleMute = useCallback(() => {
    const newMuted = !isMuted;
    setIsMuted(newMuted);
    horrorAudio.setMuted(newMuted);
  }, [isMuted]);

  /**
   * Start game (pointer lock)
   */
  const startGame = useCallback(() => {
    controlsRef.current?.lock();
  }, []);

  return (
    <div ref={containerRef} className="relative w-full h-screen bg-black">
      {/* Victory Screen - Minimalist */}
      {showVictoryScreen && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#050505] z-50">
          <div className="max-w-lg text-center space-y-8 p-8">
            <h1 className="text-4xl text-[#f0f0f0] tracking-[0.2em] mb-4" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              Scan Complete
            </h1>
            <p className="text-lg text-[#f0f0f0] mb-8" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              No vulnerabilities found
            </p>
            <div className="flex gap-4 justify-center">
              <button
                onClick={onComplete}
                className="px-8 py-4 border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-all text-sm tracking-[0.1em]"
                style={{ fontFamily: 'Consolas, Monaco, monospace' }}
              >
                View Full Report
              </button>
              <button
                onClick={() => window.location.reload()}
                className="px-8 py-4 border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-all text-sm tracking-[0.1em]"
                style={{ fontFamily: 'Consolas, Monaco, monospace' }}
              >
                Audit Another URL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Start Screen - Minimalist */}
      {!isLocked && !jumpScareActive && !showVictoryScreen && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#050505] z-40">
          <div className="max-w-lg text-center space-y-8 p-8">
            <h1 className="text-5xl text-[#f0f0f0] tracking-[0.2em] mb-6" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              AUDITROOMS
            </h1>
            <p className="text-sm text-[#777777] mb-8" style={{ fontFamily: 'Georgia, Times New Roman, serif' }}>
              Collect all four keys
            </p>
            <button
              onClick={startGame}
              className="px-10 py-4 border border-[#222222] bg-[#050505] text-[#f0f0f0] hover:bg-[#f0f0f0] hover:text-[#050505] transition-all text-sm tracking-[0.1em]"
              style={{ fontFamily: 'Consolas, Monaco, monospace' }}
            >
              ENTER
            </button>
            <div className="mt-8 pt-8 border-t border-[#222222] text-xs text-[#777777] space-y-2" style={{ fontFamily: 'Consolas, Monaco, monospace' }}>
              <p>WASD - Move</p>
              <p>Mouse - Look</p>
              <p>C - Collect</p>
            </div>
          </div>
        </div>
      )}

      {/* HUD */}
      {isLocked && !jumpScareActive && !showVictoryScreen && (
        <>
          {/* Top-left: Keys Counter - Minimal horror */}
          <div className="absolute top-6 left-6 z-30">
            <div className="bg-black/80 backdrop-blur-md border border-white/10 px-5 py-3 rounded">
              <div className="text-white/50 text-xs uppercase tracking-widest font-light mb-1">Keys Collected</div>
              <div className="text-white text-3xl font-light tracking-wider tabular-nums">
                {keysCollected}<span className="text-white/30 text-2xl"> / 4</span>
              </div>
              {nearestShrine && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="text-white/50 text-xs uppercase tracking-widest font-light mb-1">Nearby</div>
                  <div className="text-white text-sm font-light">{nearestShrine}</div>
                </div>
              )}
            </div>
          </div>

          {/* Top-right: Mute button - Minimal */}
          <div className="absolute top-6 right-6 z-30">
            <button
              onClick={toggleMute}
              className="bg-black/80 backdrop-blur-md border border-white/10 p-3 rounded hover:border-white/30 transition-colors duration-200"
              aria-label={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? (
                <VolumeX className="text-white/70" size={20} />
              ) : (
                <Volume2 className="text-white/70" size={20} />
              )}
            </button>
          </div>

          {/* Bottom-center: Controls - Minimal */}
          <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-30">
            <div className="bg-black/80 backdrop-blur-md border border-white/10 px-6 py-2 rounded">
              <div className="text-white/60 text-xs uppercase tracking-widest font-light">
                WASD Move • Mouse Look • C Collect • Q/E Turn • ESC Pause
              </div>
            </div>
          </div>

          {/* Center: Nearby Key Prompt - Minimal horror */}
          {showKeyPrompt && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30">
              <div className="bg-black/90 backdrop-blur-md border border-white/20 px-8 py-4 rounded">
                <div className="text-white text-lg font-light tracking-wide text-center">
                  Press <span className="font-normal">C</span> to collect key
                </div>
              </div>
            </div>
          )}

          {/* Top-center: All Keys Collected - Minimal */}
          {allKeysCollected && (
            <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-30">
              <div className="bg-black/90 backdrop-blur-md border border-white/20 px-8 py-3 rounded">
                <div className="text-white text-sm font-light tracking-widest text-center">
                  ALL KEYS COLLECTED — PROCEED TO NORTH EXIT
                </div>
              </div>
            </div>
          )}

          {/* Center: Near Exit Gate Prompt - Minimal */}
          {nearExitGate && allKeysCollected && (
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-30">
              <div className="bg-black/90 backdrop-blur-md border border-white/20 px-8 py-4 rounded">
                <div className="text-white text-lg font-light tracking-wide text-center">
                  Press <span className="font-normal">C</span> to open gate
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
