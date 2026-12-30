import * as THREE from 'three';

export interface BotanicalTextureSet {
  petalMap: THREE.CanvasTexture;
  petalBump: THREE.CanvasTexture;
  petalRoughness: THREE.CanvasTexture;
  leafMap: THREE.CanvasTexture;
  leafBump: THREE.CanvasTexture;
  paperBump: THREE.CanvasTexture;
  paperRoughness: THREE.CanvasTexture;
  ribbonBump: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function configureTexture(canvas: HTMLCanvasElement, isColor = false): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates compact, crisp procedural botanical maps (256px) tuned for low VRAM
 * and fast fragment sampling on mobile and integrated GPUs.
 */
export function createBotanicalTextures(): BotanicalTextureSet {
  const size = 256;

  // 1. Petal luminance + radiating vein multiplier
  const [petalCanvas, pCtx] = makeCanvas(size, size);
  const pGrad = pCtx.createLinearGradient(0, size, 0, 0);
  pGrad.addColorStop(0.0, '#c8c4c2');
  pGrad.addColorStop(0.28, '#ebe8e6');
  pGrad.addColorStop(0.75, '#ffffff');
  pGrad.addColorStop(1.0, '#faf8f6');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, size, size);

  pCtx.save();
  pCtx.strokeStyle = 'rgba(130, 120, 124, 0.16)';
  pCtx.lineCap = 'round';
  for (let i = -18; i <= 18; i++) {
    const spread = i / 18;
    pCtx.lineWidth = 1.2 - Math.abs(spread) * 0.45;
    pCtx.beginPath();
    pCtx.moveTo(size * 0.5 + spread * size * 0.08, size);
    pCtx.quadraticCurveTo(
      size * 0.5 + spread * size * 0.24,
      size * 0.48,
      size * 0.5 + spread * size * 0.56,
      size * (0.02 + Math.abs(spread) * 0.08)
    );
    pCtx.stroke();
  }
  pCtx.restore();

  // 2. Petal bump map
  const [petalBumpCanvas, pbCtx] = makeCanvas(size, size);
  pbCtx.fillStyle = '#808080';
  pbCtx.fillRect(0, 0, size, size);
  for (let i = -20; i <= 20; i++) {
    const s = i / 20;
    pbCtx.strokeStyle = i % 2 === 0 ? 'rgba(210,210,210,0.4)' : 'rgba(65,65,65,0.28)';
    pbCtx.lineWidth = 2.1 - Math.abs(s) * 0.9;
    pbCtx.beginPath();
    pbCtx.moveTo(size * 0.5 + s * size * 0.08, size);
    pbCtx.quadraticCurveTo(size * 0.5 + s * size * 0.25, size * 0.46, size * 0.5 + s * size * 0.58, 0);
    pbCtx.stroke();
  }

  // 3. Petal roughness map (dewy base -> velvety matte rim)
  const [petalRoughCanvas, prCtx] = makeCanvas(128, 128);
  const prGrad = prCtx.createLinearGradient(0, 128, 0, 0);
  prGrad.addColorStop(0.0, '#7c7c7c');
  prGrad.addColorStop(0.35, '#9d9d9d');
  prGrad.addColorStop(0.85, '#c8c8c8');
  prGrad.addColorStop(1.0, '#dcdcdc');
  prCtx.fillStyle = prGrad;
  prCtx.fillRect(0, 0, 128, 128);

  // 4. Leaf diffuse & bump (midrib + pinnate veins)
  const [leafCanvas, lCtx] = makeCanvas(size, size);
  const lGrad = lCtx.createLinearGradient(0, size, 0, 0);
  lGrad.addColorStop(0.0, '#969c92');
  lGrad.addColorStop(0.5, '#d6ded0');
  lGrad.addColorStop(1.0, '#f2f7ec');
  lCtx.fillStyle = lGrad;
  lCtx.fillRect(0, 0, size, size);

  const [leafBumpCanvas, lbCtx] = makeCanvas(size, size);
  lbCtx.fillStyle = '#7c7c7c';
  lbCtx.fillRect(0, 0, size, size);

  lCtx.strokeStyle = 'rgba(235, 245, 215, 0.55)';
  lCtx.lineWidth = 3.5;
  lCtx.beginPath();
  lCtx.moveTo(size * 0.5, size);
  lCtx.lineTo(size * 0.5, size * 0.04);
  lCtx.stroke();

  lbCtx.strokeStyle = 'rgba(230, 230, 230, 0.78)';
  lbCtx.lineWidth = 5;
  lbCtx.beginPath();
  lbCtx.moveTo(size * 0.5, size);
  lbCtx.lineTo(size * 0.5, size * 0.04);
  lbCtx.stroke();

  for (let i = 1; i <= 9; i++) {
    const yStart = size * (1 - i * 0.092);
    const yEnd = yStart - size * 0.14;
    const widthScale = Math.sin((i / 10) * Math.PI);
    const xOffset = widthScale * size * 0.44;
    for (const dir of [-1, 1]) {
      lCtx.strokeStyle = 'rgba(225, 236, 205, 0.25)';
      lCtx.lineWidth = 1.4 * widthScale + 0.4;
      lCtx.beginPath();
      lCtx.moveTo(size * 0.5, yStart);
      lCtx.quadraticCurveTo(
        size * 0.5 + dir * xOffset * 0.55,
        yStart - size * 0.04,
        size * 0.5 + dir * xOffset,
        yEnd
      );
      lCtx.stroke();

      lbCtx.strokeStyle = 'rgba(205, 205, 205, 0.4)';
      lbCtx.lineWidth = 2.0 * widthScale + 0.5;
      lbCtx.beginPath();
      lbCtx.moveTo(size * 0.5, yStart);
      lbCtx.quadraticCurveTo(
        size * 0.5 + dir * xOffset * 0.55,
        yStart - size * 0.04,
        size * 0.5 + dir * xOffset,
        yEnd
      );
      lbCtx.stroke();
    }
  }

  // 5. Paper cotton fiber grain
  const [paperBumpCanvas, papCtx] = makeCanvas(size, size);
  papCtx.fillStyle = '#808080';
  papCtx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 47.137) % size;
    const y = (i * 119.419) % size;
    const angle = (i * 1.61803) % Math.PI;
    const len = 3 + (i % 6);
    papCtx.strokeStyle = i % 2 === 0 ? 'rgba(215,215,215,0.18)' : 'rgba(45,45,45,0.18)';
    papCtx.lineWidth = 0.8;
    papCtx.beginPath();
    papCtx.moveTo(x, y);
    papCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    papCtx.stroke();
  }

  const [paperRoughCanvas, paprCtx] = makeCanvas(128, 128);
  paprCtx.fillStyle = '#d4d4d4';
  paprCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const x = (i * 29.7) % 128;
    const y = (i * 73.3) % 128;
    paprCtx.fillStyle = i % 2 === 0 ? 'rgba(235,235,235,0.22)' : 'rgba(170,170,170,0.22)';
    paprCtx.fillRect(x, y, 4, 2);
  }

  // 6. Satin ribbon micro-twill bump
  const [ribbonBumpCanvas, ribCtx] = makeCanvas(128, 128);
  ribCtx.fillStyle = '#808080';
  ribCtx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 2) {
    ribCtx.fillStyle = x % 4 === 0 ? 'rgba(165,165,165,0.42)' : 'rgba(95,95,95,0.42)';
    ribCtx.fillRect(x, 0, 1, 128);
  }

  const petalMap = configureTexture(petalCanvas, true);
  const petalBump = configureTexture(petalBumpCanvas, false);
  const petalRoughness = configureTexture(petalRoughCanvas, false);
  const leafMap = configureTexture(leafCanvas, true);
  const leafBump = configureTexture(leafBumpCanvas, false);

  const paperBump = configureTexture(paperBumpCanvas, false);
  paperBump.wrapS = THREE.RepeatWrapping;
  paperBump.wrapT = THREE.RepeatWrapping;
  paperBump.repeat.set(3, 3);

  const paperRoughness = configureTexture(paperRoughCanvas, false);
  paperRoughness.wrapS = THREE.RepeatWrapping;
  paperRoughness.wrapT = THREE.RepeatWrapping;
  paperRoughness.repeat.set(3, 3);

  const ribbonBump = configureTexture(ribbonBumpCanvas, false);
  ribbonBump.wrapS = THREE.RepeatWrapping;
  ribbonBump.wrapT = THREE.RepeatWrapping;
  ribbonBump.repeat.set(1, 20);

  return {
    petalMap,
    petalBump,
    petalRoughness,
    leafMap,
    leafBump,
    paperBump,
    paperRoughness,
    ribbonBump,
    dispose: () => {
      petalMap.dispose();
      petalBump.dispose();
      petalRoughness.dispose();
      leafMap.dispose();
      leafBump.dispose();
      paperBump.dispose();
      paperRoughness.dispose();
      ribbonBump.dispose();
    },
  };
}
