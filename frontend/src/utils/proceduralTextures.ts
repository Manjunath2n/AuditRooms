/**
 * Procedural texture generation for dark haunted house aesthetic.
 * High-contrast canvas textures inspired by "Granny" horror game.
 */

import * as THREE from 'three';

/**
 * Dark creaky wooden floorboards with planks, grain, seams, and dirt stains
 */
export function createWoodFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base dark wood color
  ctx.fillStyle = '#1a0f0a';
  ctx.fillRect(0, 0, 512, 512);

  // Draw wooden planks
  const plankWidth = 512;
  const plankHeight = 64;
  
  for (let y = 0; y < 512; y += plankHeight) {
    // Slight variation in plank darkness
    const variation = Math.random() * 20 - 10;
    const baseColor = 26 + variation;
    
    // Wood grain texture
    for (let i = 0; i < 50; i++) {
      const grainY = y + Math.random() * plankHeight;
      const grainLength = Math.random() * plankWidth;
      const grainX = Math.random() * (plankWidth - grainLength);
      const grainDarkness = Math.random() * 15;
      
      ctx.strokeStyle = `rgba(0, 0, 0, ${0.1 + Math.random() * 0.2})`;
      ctx.lineWidth = Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(grainX, grainY);
      ctx.lineTo(grainX + grainLength, grainY + (Math.random() - 0.5) * 3);
      ctx.stroke();
    }
    
    // Plank seams (gaps between boards)
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, y + plankHeight - 2, plankWidth, 2);
    
    // Deeper shadow in seam
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(0, y + plankHeight - 3, plankWidth, 1);
  }

  // Add dirt stains and water damage
  for (let i = 0; i < 15; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 20 + Math.random() * 60;
    
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, 'rgba(10, 5, 0, 0.4)');
    gradient.addColorStop(1, 'rgba(10, 5, 0, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  // Scratches and scuff marks
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const length = 20 + Math.random() * 100;
    const angle = Math.random() * Math.PI * 2;
    
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.2 + Math.random() * 0.3})`;
    ctx.lineWidth = 1 + Math.random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * length, y + Math.sin(angle) * length);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Aged, grimy haunted-house wallpaper with water stains and grime
 */
export function createPeelingWallpaperTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base grimy wallpaper color (sickly yellowish-brown)
  ctx.fillStyle = '#3a3426';
  ctx.fillRect(0, 0, 512, 512);

  // Faded vertical stripes pattern
  const stripeWidth = 32;
  for (let x = 0; x < 512; x += stripeWidth * 2) {
    ctx.fillStyle = 'rgba(50, 42, 30, 0.3)';
    ctx.fillRect(x, 0, stripeWidth, 512);
  }

  // Damask-style faded pattern
  for (let y = 0; y < 512; y += 128) {
    for (let x = 0; x < 512; x += 128) {
      ctx.fillStyle = 'rgba(60, 52, 40, 0.15)';
      ctx.beginPath();
      ctx.ellipse(x + 64, y + 64, 40, 50, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Water stains (brown splotches)
  for (let i = 0; i < 12; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 40 + Math.random() * 100;
    
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, 'rgba(40, 30, 20, 0.6)');
    gradient.addColorStop(0.5, 'rgba(50, 35, 20, 0.3)');
    gradient.addColorStop(1, 'rgba(50, 35, 20, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  // Dark grime streaks running down the wall
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * 512;
    const startY = Math.random() * 100;
    const height = 100 + Math.random() * 300;
    
    const gradient = ctx.createLinearGradient(x, startY, x, startY + height);
    gradient.addColorStop(0, 'rgba(10, 8, 5, 0.5)');
    gradient.addColorStop(1, 'rgba(10, 8, 5, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 3, startY, 6 + Math.random() * 4, height);
  }

  // Mold spots
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 5 + Math.random() * 15;
    
    ctx.fillStyle = `rgba(10, 15, 10, ${0.3 + Math.random() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Peeling edges (darker tears)
  for (let i = 0; i < 6; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 10 + Math.random() * 30;
    
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + size, y + Math.random() * size);
    ctx.lineTo(x + Math.random() * size, y + size);
    ctx.closePath();
    ctx.fill();
  }

  // Dark grime at bottom of wall
  const bottomGradient = ctx.createLinearGradient(0, 400, 0, 512);
  bottomGradient.addColorStop(0, 'rgba(10, 8, 5, 0)');
  bottomGradient.addColorStop(1, 'rgba(10, 8, 5, 0.6)');
  ctx.fillStyle = bottomGradient;
  ctx.fillRect(0, 400, 512, 112);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Cracked, moldy plaster ceiling
 */
export function createCeilingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base ceiling color (dirty grayish white)
  ctx.fillStyle = '#2a2a26';
  ctx.fillRect(0, 0, 512, 512);

  // Add texture variation
  for (let i = 0; i < 1000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const brightness = Math.random() * 20;
    
    ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness}, 0.1)`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Cracks in the plaster
  for (let i = 0; i < 15; i++) {
    const startX = Math.random() * 512;
    const startY = Math.random() * 512;
    const length = 50 + Math.random() * 200;
    
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 1 + Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    
    let x = startX;
    let y = startY;
    let angle = Math.random() * Math.PI * 2;
    
    for (let j = 0; j < length; j += 10) {
      angle += (Math.random() - 0.5) * 0.5;
      x += Math.cos(angle) * 10;
      y += Math.sin(angle) * 10;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Water damage circles (yellowish stains)
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const size = 50 + Math.random() * 120;
    
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, 'rgba(60, 50, 30, 0.4)');
    gradient.addColorStop(0.6, 'rgba(50, 45, 30, 0.2)');
    gradient.addColorStop(1, 'rgba(50, 45, 30, 0)');
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }

  // Mold clusters (dark greenish-black)
  for (let i = 0; i < 10; i++) {
    const centerX = Math.random() * 512;
    const centerY = Math.random() * 512;
    const clusterSize = 20 + Math.random() * 50;
    
    for (let j = 0; j < 15; j++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * clusterSize;
      const x = centerX + Math.cos(angle) * dist;
      const y = centerY + Math.sin(angle) * dist;
      const size = 3 + Math.random() * 10;
      
      ctx.fillStyle = `rgba(5, 10, 5, ${0.4 + Math.random() * 0.3})`;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Heavy dark wood/iron door with panels, rusty hinges, and brass doorknob
 */
export function createRustyDoorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base dark wood
  ctx.fillStyle = '#1a1410';
  ctx.fillRect(0, 0, 512, 512);

  // Wood grain
  for (let i = 0; i < 100; i++) {
    const y = Math.random() * 512;
    const length = 300 + Math.random() * 200;
    const x = (512 - length) / 2;
    
    ctx.strokeStyle = `rgba(0, 0, 0, ${0.1 + Math.random() * 0.15})`;
    ctx.lineWidth = Math.random() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + (Math.random() - 0.5) * 10);
    ctx.stroke();
  }

  // Door panels (raised rectangles)
  const panelMargin = 40;
  const panelWidth = (512 - panelMargin * 3) / 2;
  const panelHeight = (512 - panelMargin * 4) / 3;

  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 2; col++) {
      const x = panelMargin + col * (panelWidth + panelMargin);
      const y = panelMargin + row * (panelHeight + panelMargin);

      // Panel shadow (inset)
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
      ctx.lineWidth = 4;
      ctx.strokeRect(x + 2, y + 2, panelWidth - 4, panelHeight - 4);

      // Panel highlight
      ctx.strokeStyle = 'rgba(60, 50, 40, 0.3)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, panelWidth, panelHeight);
    }
  }

  // Rusty hinges (top and bottom)
  for (let i = 0; i < 2; i++) {
    const y = i === 0 ? 80 : 432;
    const x = 40;

    // Hinge plate (rusty metal)
    const hingeGradient = ctx.createLinearGradient(x, y - 20, x, y + 20);
    hingeGradient.addColorStop(0, '#3a2820');
    hingeGradient.addColorStop(0.5, '#2a1810');
    hingeGradient.addColorStop(1, '#3a2820');

    ctx.fillStyle = hingeGradient;
    ctx.fillRect(x, y - 20, 60, 40);

    // Rust spots
    for (let j = 0; j < 8; j++) {
      const rustX = x + Math.random() * 60;
      const rustY = y - 20 + Math.random() * 40;
      ctx.fillStyle = `rgba(100, 50, 20, ${0.3 + Math.random() * 0.4})`;
      ctx.beginPath();
      ctx.arc(rustX, rustY, 2 + Math.random() * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    // Screws
    for (let j = 0; j < 3; j++) {
      const screwX = x + 15 + j * 15;
      const screwY = y;

      ctx.fillStyle = '#1a1410';
      ctx.beginPath();
      ctx.arc(screwX, screwY, 4, 0, Math.PI * 2);
      ctx.fill();

      // Screw slot
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(screwX - 3, screwY);
      ctx.lineTo(screwX + 3, screwY);
      ctx.stroke();
    }
  }

  // Brass doorknob (right side, center)
  const knobX = 450;
  const knobY = 256;

  const knobGradient = ctx.createRadialGradient(knobX, knobY, 0, knobX, knobY, 20);
  knobGradient.addColorStop(0, '#8b7355');
  knobGradient.addColorStop(0.5, '#6b5335');
  knobGradient.addColorStop(1, '#4b3315');

  ctx.fillStyle = knobGradient;
  ctx.beginPath();
  ctx.arc(knobX, knobY, 20, 0, Math.PI * 2);
  ctx.fill();

  // Tarnish on knob
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 15;
    const x = knobX + Math.cos(angle) * dist;
    const y = knobY + Math.sin(angle) * dist;

    ctx.fillStyle = `rgba(30, 20, 10, ${0.2 + Math.random() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Genuinely creepy analog-horror entity face
 */
export function createHorrorFaceTexture(type: 'security' | 'links' | 'a11y' | 'perf'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Dark vignette background
  const vignetteGradient = ctx.createRadialGradient(256, 256, 100, 256, 256, 300);
  vignetteGradient.addColorStop(0, 'rgba(20, 10, 10, 0.9)');
  vignetteGradient.addColorStop(1, 'rgba(0, 0, 0, 1)');
  ctx.fillStyle = vignetteGradient;
  ctx.fillRect(0, 0, 512, 512);

  // Add static/grain
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const brightness = Math.random() * 50;
    ctx.fillStyle = `rgba(${brightness}, ${brightness}, ${brightness}, 0.1)`;
    ctx.fillRect(x, y, 1, 1);
  }

  // Type-specific variations
  switch (type) {
    case 'security':
      drawSecurityFace(ctx);
      break;
    case 'links':
      drawLinksFace(ctx);
      break;
    case 'a11y':
      drawA11yFace(ctx);
      break;
    case 'perf':
      drawPerfFace(ctx);
      break;
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * Security monster: Pale skull with hollow eye sockets and red pinprick eyes
 */
function drawSecurityFace(ctx: CanvasRenderingContext2D): void {
  // Pale distorted skull shape
  ctx.fillStyle = '#c8c0b0';
  ctx.beginPath();
  ctx.ellipse(256, 280, 100, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark shadows under eye sockets
  for (let i = 0; i < 2; i++) {
    const x = 256 + (i === 0 ? -50 : 50);
    const y = 240;

    const shadowGradient = ctx.createRadialGradient(x, y, 0, x, y, 40);
    shadowGradient.addColorStop(0, '#000000');
    shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.fillStyle = shadowGradient;
    ctx.beginPath();
    ctx.ellipse(x, y, 35, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hollow eye sockets (pitch black)
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tiny glowing red pinprick in center
    const glowGradient = ctx.createRadialGradient(x, y, 0, x, y, 8);
    glowGradient.addColorStop(0, '#ff0000');
    glowGradient.addColorStop(0.5, '#aa0000');
    glowGradient.addColorStop(1, 'rgba(170, 0, 0, 0)');

    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Nose cavity (dark triangle)
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.moveTo(256, 280);
  ctx.lineTo(246, 300);
  ctx.lineTo(266, 300);
  ctx.closePath();
  ctx.fill();

  // Stretched wide screaming mouth
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(256, 340, 60, 40, 0, 0, Math.PI * 2);
  ctx.fill();

  // Visible teeth/jaw
  ctx.fillStyle = '#a8a098';
  for (let i = 0; i < 8; i++) {
    const x = 206 + i * 15;
    const y = 320;
    ctx.fillRect(x, y, 10, 20);
  }

  // Cracks in skull
  for (let i = 0; i < 5; i++) {
    const startX = 200 + Math.random() * 112;
    const startY = 200 + Math.random() * 100;

    ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(startX, startY);

    let x = startX;
    let y = startY;
    let angle = Math.random() * Math.PI * 2;

    for (let j = 0; j < 30; j += 5) {
      angle += (Math.random() - 0.5) * 0.8;
      x += Math.cos(angle) * 5;
      y += Math.sin(angle) * 5;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/**
 * Broken links monster: Glitched distorted face with static
 */
function drawLinksFace(ctx: CanvasRenderingContext2D): void {
  // Pale grayish face with glitch effect
  ctx.fillStyle = '#b0a098';
  ctx.beginPath();
  ctx.ellipse(256, 260, 90, 120, 0, 0, Math.PI * 2);
  ctx.fill();

  // Horizontal glitch lines (RGB split effect)
  for (let i = 0; i < 20; i++) {
    const y = 180 + Math.random() * 160;
    const height = 2 + Math.random() * 6;

    ctx.fillStyle = 'rgba(255, 0, 0, 0.3)';
    ctx.fillRect(166 - 5, y, 180, height);

    ctx.fillStyle = 'rgba(0, 255, 255, 0.3)';
    ctx.fillRect(166 + 5, y, 180, height);
  }

  // Distorted hollow eyes
  for (let i = 0; i < 2; i++) {
    const baseX = 256 + (i === 0 ? -45 : 45);
    const y = 240;

    // Glitched eye socket
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(baseX, y, 25, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    // RGB glitch offset
    ctx.fillStyle = 'rgba(255, 0, 0, 0.4)';
    ctx.beginPath();
    ctx.ellipse(baseX - 3, y, 25, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0, 255, 255, 0.4)';
    ctx.beginPath();
    ctx.ellipse(baseX + 3, y, 25, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    // White glowing pinprick
    const glowGradient = ctx.createRadialGradient(baseX, y, 0, baseX, y, 10);
    glowGradient.addColorStop(0, '#ffffff');
    glowGradient.addColorStop(0.5, '#cccccc');
    glowGradient.addColorStop(1, 'rgba(200, 200, 200, 0)');

    ctx.fillStyle = glowGradient;
    ctx.beginPath();
    ctx.arc(baseX, y, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(baseX, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Distorted screaming mouth (stretched vertically)
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(256, 320, 35, 60, 0, 0, Math.PI * 2);
  ctx.fill();

  // Digital corruption blocks
  for (let i = 0; i < 15; i++) {
    const x = 180 + Math.random() * 152;
    const y = 180 + Math.random() * 160;
    const size = 5 + Math.random() * 15;

    ctx.fillStyle = `rgba(0, 0, 0, ${0.3 + Math.random() * 0.5})`;
    ctx.fillRect(x, y, size, size);
  }
}

/**
 * Accessibility monster: Eyeless face with stitched-shut eyes
 */
function drawA11yFace(ctx: CanvasRenderingContext2D): void {
  // Very pale, almost white face
  ctx.fillStyle = '#d8d0c8';
  ctx.beginPath();
  ctx.ellipse(256, 270, 95, 125, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark shadows where eyes should be
  for (let i = 0; i < 2; i++) {
    const x = 256 + (i === 0 ? -48 : 48);
    const y = 245;

    // Sunken shadow
    const shadowGradient = ctx.createRadialGradient(x, y, 0, x, y, 35);
    shadowGradient.addColorStop(0, 'rgba(50, 40, 40, 0.6)');
    shadowGradient.addColorStop(1, 'rgba(50, 40, 40, 0)');

    ctx.fillStyle = shadowGradient;
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stitched shut (crude surgical stitches)
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 25, y);
    ctx.lineTo(x + 25, y);
    ctx.stroke();

    // Stitch marks (X patterns)
    for (let j = 0; j < 5; j++) {
      const stitchX = x - 20 + j * 10;
      ctx.strokeStyle = '#1a1410';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(stitchX - 3, y - 5);
      ctx.lineTo(stitchX + 3, y + 5);
      ctx.moveTo(stitchX + 3, y - 5);
      ctx.lineTo(stitchX - 3, y + 5);
      ctx.stroke();
    }
  }

  // Mouth sewn shut as well
  const mouthY = 330;
  ctx.strokeStyle = '#000000';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(216, mouthY);
  ctx.lineTo(296, mouthY);
  ctx.stroke();

  // Mouth stitches
  for (let i = 0; i < 7; i++) {
    const x = 220 + i * 13;
    ctx.strokeStyle = '#1a1410';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 3, mouthY - 6);
    ctx.lineTo(x + 3, mouthY + 6);
    ctx.moveTo(x + 3, mouthY - 6);
    ctx.lineTo(x - 3, mouthY + 6);
    ctx.stroke();
  }

  // Tears of blood running down
  for (let i = 0; i < 2; i++) {
    const x = 256 + (i === 0 ? -48 : 48);
    const startY = 255;

    const tearGradient = ctx.createLinearGradient(x, startY, x, startY + 60);
    tearGradient.addColorStop(0, 'rgba(100, 20, 20, 0.8)');
    tearGradient.addColorStop(1, 'rgba(100, 20, 20, 0)');

    ctx.fillStyle = tearGradient;
    ctx.fillRect(x - 2, startY, 4, 60);
  }

  // Bruising around face
  for (let i = 0; i < 8; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 30;
    const x = 256 + Math.cos(angle) * dist;
    const y = 270 + Math.sin(angle) * dist;
    const size = 15 + Math.random() * 25;

    const bruiseGradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    bruiseGradient.addColorStop(0, 'rgba(60, 40, 60, 0.4)');
    bruiseGradient.addColorStop(1, 'rgba(60, 40, 60, 0)');

    ctx.fillStyle = bruiseGradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
}

/**
 * Performance monster: Decaying, melting face
 */
function drawPerfFace(ctx: CanvasRenderingContext2D): void {
  // Sickly greenish-gray face
  ctx.fillStyle = '#8a9080';
  ctx.beginPath();
  ctx.ellipse(256, 280, 100, 130, 0, 0, Math.PI * 2);
  ctx.fill();

  // Melting/dripping effect
  for (let i = 0; i < 8; i++) {
    const x = 180 + i * 20;
    const startY = 350 + Math.random() * 20;
    const length = 30 + Math.random() * 60;

    const dripGradient = ctx.createLinearGradient(x, startY, x, startY + length);
    dripGradient.addColorStop(0, '#7a8070');
    dripGradient.addColorStop(1, 'rgba(122, 128, 112, 0)');

    ctx.fillStyle = dripGradient;
    ctx.fillRect(x - 3, startY, 6, length);
  }

  // Sunken, dead eyes
  for (let i = 0; i < 2; i++) {
    const x = 256 + (i === 0 ? -50 : 50);
    const y = 250;

    // Deep socket shadow
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.ellipse(x, y, 30, 35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Yellowed, bloodshot eye
    ctx.fillStyle = '#c8c090';
    ctx.beginPath();
    ctx.ellipse(x, y, 20, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris (murky green)
    ctx.fillStyle = '#4a5a40';
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.fill();

    // Pupil (dilated black)
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x, y, 8, 0, Math.PI * 2);
    ctx.fill();

    // Tiny white reflection
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x - 3, y - 3, 2, 0, Math.PI * 2);
    ctx.fill();

    // Bloodshot veins
    for (let j = 0; j < 5; j++) {
      const angle = Math.random() * Math.PI * 2;
      ctx.strokeStyle = 'rgba(150, 50, 50, 0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * 18, y + Math.sin(angle) * 18);
      ctx.stroke();
    }
  }

  // Gaping mouth with visible throat
  ctx.fillStyle = '#1a0a0a';
  ctx.beginPath();
  ctx.ellipse(256, 350, 50, 45, 0, 0, Math.PI * 2);
  ctx.fill();

  // Rotting teeth
  ctx.fillStyle = '#6a6050';
  for (let i = 0; i < 6; i++) {
    const x = 216 + i * 16;
    const y = 325;
    const height = 15 + Math.random() * 10;

    ctx.fillRect(x, y, 10, height);

    // Decay spots
    ctx.fillStyle = '#3a3020';
    ctx.fillRect(x + 2, y + 5, 3, 3);
    ctx.fillStyle = '#6a6050';
  }

  // Skin lesions and decay spots
  for (let i = 0; i < 15; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * 90;
    const x = 256 + Math.cos(angle) * dist;
    const y = 280 + Math.sin(angle) * dist * 0.7;
    const size = 5 + Math.random() * 12;

    ctx.fillStyle = `rgba(40, 50, 30, ${0.5 + Math.random() * 0.4})`;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }

  // Flies or maggots (small dots)
  for (let i = 0; i < 20; i++) {
    const x = 180 + Math.random() * 152;
    const y = 200 + Math.random() * 180;

    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(x, y, 1 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Glowing antique brass skeleton key
 */
export function createKeyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Transparent background
  ctx.clearRect(0, 0, 256, 256);

  // Golden glow
  const glowGradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 100);
  glowGradient.addColorStop(0, 'rgba(255, 215, 0, 0.8)');
  glowGradient.addColorStop(0.5, 'rgba(255, 200, 0, 0.4)');
  glowGradient.addColorStop(1, 'rgba(255, 200, 0, 0)');

  ctx.fillStyle = glowGradient;
  ctx.fillRect(0, 0, 256, 256);

  // Key head (ornate circle)
  const headGradient = ctx.createRadialGradient(128, 80, 0, 128, 80, 25);
  headGradient.addColorStop(0, '#d4af37');
  headGradient.addColorStop(0.6, '#b8941e');
  headGradient.addColorStop(1, '#8b7310');

  ctx.fillStyle = headGradient;
  ctx.beginPath();
  ctx.arc(128, 80, 25, 0, Math.PI * 2);
  ctx.fill();

  // Inner circle (hollow)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.arc(128, 80, 10, 0, Math.PI * 2);
  ctx.fill();

  // Key shaft
  const shaftGradient = ctx.createLinearGradient(118, 105, 138, 105);
  shaftGradient.addColorStop(0, '#8b7310');
  shaftGradient.addColorStop(0.5, '#d4af37');
  shaftGradient.addColorStop(1, '#8b7310');

  ctx.fillStyle = shaftGradient;
  ctx.fillRect(123, 105, 10, 70);

  // Key teeth (at bottom)
  ctx.fillStyle = '#b8941e';
  ctx.fillRect(123, 175, 10, 10);
  ctx.fillRect(123, 190, 10, 10);
  ctx.fillRect(133, 185, 8, 8);

  // Highlight shine
  ctx.fillStyle = 'rgba(255, 255, 200, 0.6)';
  ctx.beginPath();
  ctx.ellipse(135, 75, 8, 12, Math.PI / 4, 0, Math.PI * 2);
  ctx.fill();

  // Aged patina spots
  for (let i = 0; i < 8; i++) {
    const x = 110 + Math.random() * 36;
    const y = 65 + Math.random() * 125;

    ctx.fillStyle = `rgba(60, 50, 30, ${0.2 + Math.random() * 0.3})`;
    ctx.beginPath();
    ctx.arc(x, y, 2 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}
