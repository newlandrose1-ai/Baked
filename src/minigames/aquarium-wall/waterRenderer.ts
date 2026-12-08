/**
 * Adapted from newlandrose1-ai/Fishtank (commit c96e3ee) — 'Garage Aquarium Wall' widget. Originals preserved in docs/incoming/fishtank/. See that README for what was left out and why. This file is verbatim except for this header.
 */
import { LIGHT_PALETTES, SUBSTRATE_STYLES } from './presets';
import type {
  AerationLevel,
  FishEntity,
  FlowLevel,
  TankConfig,
  TankRenderContext,
} from './types';

interface WaveNode {
  y: number;
  vy: number;
}

interface Bubble {
  x: number;
  y: number;
  r: number;
  vy: number;
  wobblePhase: number;
  wobbleSpeed: number;
  alpha: number;
}

interface WaterMote {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  phase: number;
  alpha: number;
}

interface Pebble {
  xRatio: number;
  depthRatio: number;
  rx: number;
  ry: number;
  colorIdx: number;
  rot: number;
  outlined: boolean;
}

const INK_COLOR = '#181311';

export class TankWaterSimulation {
  private nodes: WaveNode[] = [];
  private bubbles: Bubble[] = [];
  private motes: WaterMote[] = [];
  private pebbles: Pebble[] = [];
  private bubbleSpawnAcc = 0;
  private width = 320;
  private height = 220;
  private readonly nodeCount = 48;

  constructor(width: number, height: number) {
    this.resize(width, height);
    this.initNodes();
    this.initMotes();
    this.initPebbles();
  }

  resize(width: number, height: number): void {
    this.width = Math.max(64, width);
    this.height = Math.max(64, height);
    if (this.nodes.length === 0) {
      this.initNodes();
    }
    if (this.motes.length === 0) {
      this.initMotes();
    }
  }

  private initNodes(): void {
    this.nodes = Array.from({ length: this.nodeCount }, () => ({
      y: 0,
      vy: 0,
    }));
  }

  private initMotes(): void {
    this.motes = Array.from({ length: 16 }, () => ({
      x: Math.random() * this.width,
      y: Math.random() * this.height,
      size: Math.random() > 0.6 ? 2 : 1.5,
      vx: 3.5 + Math.random() * 6,
      vy: -1.5 + Math.random() * 3,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.22 + Math.random() * 0.26,
    }));
  }

  private initPebbles(): void {
    this.pebbles = Array.from({ length: 22 }, (_, i) => ({
      xRatio: (i + 0.25 + Math.random() * 0.5) / 22,
      depthRatio: 0.16 + Math.random() * 0.7,
      rx: 2.2 + Math.random() * 3.6,
      ry: 1.4 + Math.random() * 1.9,
      colorIdx: Math.floor(Math.random() * 4),
      rot: (Math.random() - 0.5) * 0.35,
      outlined: i % 2 === 0,
    }));
  }

  splash(normX: number, velocity: number): void {
    const idx = Math.max(
      1,
      Math.min(this.nodeCount - 2, Math.round(normX * (this.nodeCount - 1)))
    );
    const radius = 3;
    for (let i = -radius; i <= radius; i++) {
      const target = idx + i;
      if (target >= 0 && target < this.nodeCount) {
        const falloff = Math.cos((i / (radius + 1)) * (Math.PI * 0.5));
        this.nodes[target].vy += velocity * falloff;
      }
    }
  }

  spawnBubbleBurst(normX: number, normY: number, count = 8): void {
    const baseX = normX * this.width;
    const baseY = normY * this.height;
    for (let i = 0; i < count; i++) {
      this.bubbles.push({
        x: baseX + (Math.random() - 0.5) * 16,
        y: baseY + (Math.random() - 0.5) * 10,
        r: 1.6 + Math.random() * 3.0,
        vy: 38 + Math.random() * 40,
        wobblePhase: Math.random() * Math.PI * 2,
        wobbleSpeed: 3 + Math.random() * 3,
        alpha: 0.72 + Math.random() * 0.25,
      });
    }
  }

  step(
    dt: number,
    time: number,
    tank: TankConfig,
    reducedMotion: boolean
  ): void {
    const clampedDt = Math.min(dt, 0.04);
    const waterTopY = this.height * (1 - tank.waterLevel);
    const floorY = this.height - this.getFrontSubstrateHeight();

    if (reducedMotion) {
      for (let i = 0; i < this.nodeCount; i++) {
        this.nodes[i].y = Math.sin(i * 0.35) * 1.1;
        this.nodes[i].vy = 0;
      }
      return;
    }

    const tension = 165;
    const damping = 2.7;
    const spread = 0.24;

    const flowAmp =
      tank.flow === 'current' ? 1.5 : tank.flow === 'breeze' ? 0.85 : 0.35;
    const flowSpeed =
      tank.flow === 'current' ? 3.1 : tank.flow === 'breeze' ? 2.0 : 1.2;

    for (let i = 0; i < this.nodeCount; i++) {
      const n = this.nodes[i];
      const ambientWave =
        Math.sin(time * flowSpeed + i * 0.3) * flowAmp +
        Math.cos(time * (flowSpeed * 0.6) - i * 0.18) * (flowAmp * 0.5);
      const force = -tension * (n.y - ambientWave) - damping * n.vy;
      n.vy += force * clampedDt;
    }

    for (let i = 0; i < this.nodeCount; i++) {
      this.nodes[i].y += this.nodes[i].vy * clampedDt;
    }

    const leftDeltas = new Float32Array(this.nodeCount);
    const rightDeltas = new Float32Array(this.nodeCount);

    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < this.nodeCount; i++) {
        if (i > 0) {
          leftDeltas[i] = spread * (this.nodes[i].y - this.nodes[i - 1].y);
          this.nodes[i - 1].vy += leftDeltas[i] * 25 * clampedDt;
        }
        if (i < this.nodeCount - 1) {
          rightDeltas[i] = spread * (this.nodes[i].y - this.nodes[i + 1].y);
          this.nodes[i + 1].vy += rightDeltas[i] * 25 * clampedDt;
        }
      }
      for (let i = 0; i < this.nodeCount; i++) {
        if (i > 0) this.nodes[i - 1].y += leftDeltas[i];
        if (i < this.nodeCount - 1) this.nodes[i + 1].y += rightDeltas[i];
      }
    }

    const emissionRate = getBubbleRate(tank.aeration);
    if (emissionRate > 0) {
      this.bubbleSpawnAcc += emissionRate * clampedDt;
      const diffuserX = this.getDiffuserX(tank);
      const diffuserY = floorY - this.getIsoDepthY() * 0.56;
      while (this.bubbleSpawnAcc >= 1) {
        this.bubbleSpawnAcc -= 1;
        this.bubbles.push({
          x: diffuserX + (Math.random() - 0.5) * 10,
          y: diffuserY,
          r:
            tank.aeration === 'turbo'
              ? 1.5 + Math.random() * 2.8
              : 1.3 + Math.random() * 2.0,
          vy:
            tank.aeration === 'turbo'
              ? 46 + Math.random() * 38
              : 30 + Math.random() * 28,
          wobblePhase: Math.random() * Math.PI * 2,
          wobbleSpeed: 2.8 + Math.random() * 2.6,
          alpha: 0.72 + Math.random() * 0.25,
        });
      }
    }

    const currentDrift =
      tank.flow === 'current' ? 13 : tank.flow === 'breeze' ? 5.5 : 1.2;

    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y -= b.vy * clampedDt;
      b.wobblePhase += b.wobbleSpeed * clampedDt;
      b.x +=
        (Math.sin(b.wobblePhase) * 8 + currentDrift * 0.35) * clampedDt;

      if (b.y <= waterTopY + 2) {
        const normX = Math.max(0.05, Math.min(0.95, b.x / this.width));
        this.splash(normX, -b.r * 4.6);
        this.bubbles.splice(i, 1);
      }
    }
    if (this.bubbles.length > 120) {
      this.bubbles.splice(0, this.bubbles.length - 120);
    }

    const moteMul =
      tank.flow === 'current' ? 1.7 : tank.flow === 'breeze' ? 1.0 : 0.4;
    for (const m of this.motes) {
      m.phase += clampedDt * 1.4;
      m.x += (m.vx * moteMul + Math.sin(m.phase) * 2.5) * clampedDt;
      m.y += (m.vy + Math.cos(m.phase * 0.8) * 2) * clampedDt;

      if (m.x > this.width + 4) m.x = -4;
      if (m.x < -4) m.x = this.width + 4;
      if (m.y < waterTopY + 8) m.y = floorY - 8;
      if (m.y > floorY - 4) m.y = waterTopY + 10;
    }
  }

  private getFrontSubstrateHeight(): number {
    return Math.max(10, Math.min(20, Math.round(this.height * 0.085)));
  }

  private getIsoInsetX(): number {
    return Math.max(8, Math.round(this.width * 0.075));
  }

  private getIsoDepthY(): number {
    return Math.max(11, Math.min(34, Math.round(this.height * 0.135)));
  }

  private getDiffuserX(tank: TankConfig): number {
    if (tank.decorTheme === 'neon-arcade' || tank.decorTheme === 'garage-wreck') {
      return this.width * 0.87;
    }
    return this.width * 0.14;
  }

  private getSurfaceOffsetAtNorm(normX: number): number {
    const idx = Math.max(
      0,
      Math.min(this.nodeCount - 1, Math.round(normX * (this.nodeCount - 1)))
    );
    return this.nodes[idx]?.y ?? 0;
  }

  render(
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    time: number,
    fishInTank: FishEntity[],
    renderFishLayer?: (
      ctx: CanvasRenderingContext2D,
      tank: TankConfig,
      fishInTank: FishEntity[],
      bounds: TankRenderContext
    ) => void
  ): void {
    const w = this.width;
    const h = this.height;
    const palette = LIGHT_PALETTES[tank.lightMode];
    const substrateStyle = SUBSTRATE_STYLES[tank.substrate];

    const frontSubH = this.getFrontSubstrateHeight();
    const frontFloorY = h - frontSubH;
    const isoInsetX = this.getIsoInsetX();
    const isoDepthY = this.getIsoDepthY();
    const backFloorY = frontFloorY - isoDepthY;
    const propAnchorY = backFloorY + isoDepthY * 0.58;

    const waterFrontY = h * (1 - tank.waterLevel);
    const waterBackY = Math.max(5, waterFrontY - isoDepthY * 0.68);

    ctx.clearRect(0, 0, w, h);

    // 1. 3/4 Isometric Glass Tank Interior Box
    const backGrad = ctx.createLinearGradient(0, 0, 0, h);
    backGrad.addColorStop(0, palette.backWallTop);
    backGrad.addColorStop(1, palette.backWallBottom);
    ctx.fillStyle = backGrad;
    ctx.fillRect(0, 0, w, h);

    // Isometric Left & Right Side Glass Walls
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(isoInsetX, isoDepthY * 0.42);
    ctx.lineTo(isoInsetX, backFloorY);
    ctx.lineTo(0, frontFloorY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - isoInsetX, isoDepthY * 0.42);
    ctx.lineTo(w - isoInsetX, backFloorY);
    ctx.lineTo(w, frontFloorY);
    ctx.closePath();
    ctx.fill();

    // Crisp Isometric Corner Lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(isoInsetX, isoDepthY * 0.42);
    ctx.lineTo(isoInsetX, backFloorY);
    ctx.moveTo(w - isoInsetX, isoDepthY * 0.42);
    ctx.lineTo(w - isoInsetX, backFloorY);
    ctx.moveTo(0, 0);
    ctx.lineTo(isoInsetX, isoDepthY * 0.42);
    ctx.moveTo(w, 0);
    ctx.lineTo(w - isoInsetX, isoDepthY * 0.42);
    ctx.stroke();

    // 2. Stepped Cel-Shaded Water Body
    ctx.save();
    this.traceIsometricWaterClip(ctx, waterFrontY, waterBackY, isoInsetX, w, h);
    ctx.clip();

    const waterSpan = Math.max(16, backFloorY - waterBackY);
    ctx.fillStyle = palette.waterBandTop;
    ctx.fillRect(0, waterBackY - 12, w, waterSpan * 0.36 + 12);

    ctx.fillStyle = palette.waterBandMid;
    ctx.fillRect(0, waterBackY + waterSpan * 0.36, w, waterSpan * 0.34);

    ctx.fillStyle = palette.waterBandDeep;
    ctx.fillRect(
      0,
      waterBackY + waterSpan * 0.7,
      w,
      h - (waterBackY + waterSpan * 0.7) + 4
    );

    if (tank.lightMode !== 'off') {
      const rayCount = w > 220 ? 3 : 2;
      for (let i = 0; i < rayCount; i++) {
        const anchorNorm = (i + 0.6) / (rayCount + 0.2);
        const waveOffset = this.getSurfaceOffsetAtNorm(anchorNorm);
        const topX = w * anchorNorm + Math.sin(time * 0.7 + i * 1.4) * 5;
        const topW = Math.max(10, w * 0.08);
        const botX = topX + 14 + waveOffset * 1.2;
        const botW = topW * 1.8;

        ctx.fillStyle = palette.rayColor;
        ctx.beginPath();
        ctx.moveTo(topX - topW * 0.5, waterBackY);
        ctx.lineTo(topX + topW * 0.5, waterBackY);
        ctx.lineTo(botX + botW * 0.5, frontFloorY);
        ctx.lineTo(botX - botW * 0.5, frontFloorY);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 3. Isometric Substrate Floor Plane + Front Cross-Section
    this.drawIsometricSubstrate(
      ctx,
      tank,
      substrateStyle,
      palette.causticColor,
      isoInsetX,
      backFloorY,
      frontFloorY,
      time
    );

    // 4. Air Stone & Airline Tube
    this.drawAirStone(ctx, tank, backFloorY, frontFloorY, waterBackY);

    // 5. Crisp Low-Poly Isometric 3D Models per Tank Personality
    if (tank.upgradeLevel >= 1) {
      this.drawPersonalityDecor(
        ctx,
        tank,
        w,
        backFloorY,
        propAnchorY,
        waterFrontY,
        time
      );
    }

    // 6. Future Host Fish Layer
    if (renderFishLayer && fishInTank.length > 0) {
      ctx.save();
      renderFishLayer(ctx, tank, fishInTank, {
        width: w,
        height: h,
        waterTopY: waterFrontY,
        floorY: propAnchorY,
        time,
      });
      ctx.restore();
    }

    // 7. Suspended Water Motes
    for (const m of this.motes) {
      if (m.y < waterFrontY + 4 || m.y > propAnchorY) continue;
      ctx.fillStyle = `rgba(235, 249, 255, ${
        tank.lightMode === 'off' ? m.alpha * 0.35 : m.alpha
      })`;
      ctx.fillRect(Math.round(m.x), Math.round(m.y), m.size, m.size);
    }

    // 8. Crisp Ink-Rimmed Bubbles
    for (const b of this.bubbles) {
      ctx.save();
      ctx.fillStyle = `rgba(214, 246, 255, ${b.alpha * 0.35})`;
      ctx.strokeStyle = 'rgba(24, 19, 17, 0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(
        Math.round(b.x - b.r * 0.45),
        Math.round(b.y - b.r * 0.45),
        1.5,
        1.5
      );
      ctx.restore();
    }

    // 9. Isometric Water Top Surface Plane
    ctx.fillStyle = palette.surfacePlane;
    ctx.beginPath();
    ctx.moveTo(isoInsetX, waterBackY);
    ctx.lineTo(w - isoInsetX, waterBackY);
    ctx.lineTo(w, waterFrontY + this.nodes[this.nodeCount - 1].y);
    this.traceReverseSurfaceCurve(ctx, waterFrontY, w);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, waterFrontY + this.nodes[0].y);
    ctx.lineTo(isoInsetX, waterBackY);
    ctx.lineTo(w - isoInsetX, waterBackY);
    ctx.lineTo(w, waterFrontY + this.nodes[this.nodeCount - 1].y);
    ctx.stroke();

    ctx.strokeStyle = palette.surfaceRibbon;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    this.traceSurfaceCurve(ctx, waterFrontY + 2.2, w);
    ctx.stroke();

    ctx.restore(); // end water clip

    // 10. Floating Isometric Lily Pad for Boot Tank Lv3
    if (tank.decorTheme === 'sunken-boot' && tank.upgradeLevel >= 3) {
      this.drawIsoFloatingPad(ctx, w * 0.72, waterFrontY, time);
    }

    // 11. Front Water Crest Line
    ctx.save();
    ctx.strokeStyle = 'rgba(24, 19, 17, 0.45)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    this.traceSurfaceCurve(ctx, waterFrontY, w);
    ctx.stroke();

    ctx.strokeStyle = palette.surfaceHighlight;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    this.traceSurfaceCurve(ctx, waterFrontY - 0.5, w);
    ctx.stroke();
    ctx.restore();

    // 12. Cel-Shaded Front Glass Glare
    this.drawCelGlassOverlay(ctx, w, h);
  }

  /* --------------------------------------------------------------------------
   * Isometric 3D Basic Geometry Primitives (Lit Top, Left Face, Shaded Right)
   * ------------------------------------------------------------------------ */

  /**
   * Draws a 3/4 isometric cuboid centered horizontally at (cx, baseY).
   * Front corner faces slightly forward-left/right for clear 3-face readability.
   */
  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    widthL: number,
    widthR: number,
    height: number,
    topColor: string,
    leftColor: string,
    rightColor: string,
    lineWidth = 1.4
  ): void {
    const tiltL = widthL * 0.36;
    const tiltR = widthR * 0.36;

    // Bottom corner at (cx, baseY)
    const bx = cx;
    const by = baseY;
    const lx = cx - widthL;
    const ly = baseY - tiltL;
    const rx = cx + widthR;
    const ry = baseY - tiltR;
    const tx = cx + (widthR - widthL);
    const ty = baseY - (tiltL + tiltR);

    ctx.save();
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';

    // Left visible face
    ctx.fillStyle = leftColor;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(lx, ly);
    ctx.lineTo(lx, ly - height);
    ctx.lineTo(bx, by - height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Right visible face
    ctx.fillStyle = rightColor;
    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(rx, ry);
    ctx.lineTo(rx, ry - height);
    ctx.lineTo(bx, by - height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Top lit face
    ctx.fillStyle = topColor;
    ctx.beginPath();
    ctx.moveTo(bx, by - height);
    ctx.lineTo(lx, ly - height);
    ctx.lineTo(tx, ty - height);
    ctx.lineTo(rx, ry - height);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  /**
   * Draws an isometric stepped pyramid / crystal spire
   */
  private drawIsoCrystal(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    radius: number,
    height: number,
    leftColor: string,
    rightColor: string,
    glowColor?: string
  ): void {
    const tipX = cx;
    const tipY = baseY - height;
    const lx = cx - radius;
    const ly = baseY - radius * 0.38;
    const rx = cx + radius;
    const ry = baseY - radius * 0.38;

    ctx.save();
    if (glowColor) {
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
    }
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.3;
    ctx.lineJoin = 'round';

    ctx.fillStyle = leftColor;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(lx, ly);
    ctx.lineTo(tipX, tipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = rightColor;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.lineTo(rx, ry);
    ctx.lineTo(tipX, tipY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawIsometricSubstrate(
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    substrateStyle: {
      baseColor: string;
      topColor: string;
      shadowColor: string;
      pebbleColors: string[];
    },
    causticColor: string,
    isoInsetX: number,
    backFloorY: number,
    frontFloorY: number,
    time: number
  ): void {
    const w = this.width;
    const h = this.height;

    ctx.save();

    ctx.fillStyle = substrateStyle.topColor;
    ctx.beginPath();
    ctx.moveTo(isoInsetX, backFloorY);
    ctx.lineTo(w - isoInsetX, backFloorY);
    ctx.lineTo(w, frontFloorY);
    ctx.lineTo(0, frontFloorY);
    ctx.closePath();
    ctx.fill();

    const depthShade = ctx.createLinearGradient(0, backFloorY, 0, frontFloorY);
    depthShade.addColorStop(0, 'rgba(18, 16, 15, 0.34)');
    depthShade.addColorStop(1, 'rgba(18, 16, 15, 0)');
    ctx.fillStyle = depthShade;
    ctx.fill();

    ctx.fillStyle = substrateStyle.baseColor;
    ctx.fillRect(0, frontFloorY, w, h - frontFloorY);
    ctx.fillStyle = substrateStyle.shadowColor;
    ctx.fillRect(0, h - 4, w, 4);

    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, frontFloorY);
    ctx.lineTo(w, frontFloorY);
    ctx.moveTo(0, frontFloorY);
    ctx.lineTo(isoInsetX, backFloorY);
    ctx.lineTo(w - isoInsetX, backFloorY);
    ctx.lineTo(w, frontFloorY);
    ctx.stroke();

    for (const p of this.pebbles) {
      const spanX = w - isoInsetX * 2 * (1 - p.depthRatio);
      const leftEdge = isoInsetX * (1 - p.depthRatio);
      const px = leftEdge + p.xRatio * spanX;
      const py = backFloorY + p.depthRatio * (frontFloorY - backFloorY);

      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.rot);
      ctx.fillStyle = substrateStyle.pebbleColors[p.colorIdx];
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      if (p.outlined) {
        ctx.strokeStyle = 'rgba(24, 19, 17, 0.65)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
      ctx.restore();
    }

    if (tank.lightMode !== 'off') {
      ctx.fillStyle = causticColor;
      const cells = Math.max(3, Math.round(w / 56));
      for (let i = 0; i < cells; i++) {
        const cx =
          ((i + 0.5) / cells) * w + Math.sin(time * 1.4 + i * 1.6) * 8;
        const cy =
          backFloorY +
          (frontFloorY - backFloorY) * 0.55 +
          Math.cos(time * 1.1 + i * 2) * 1.8;
        const rx = (w / cells) * (0.3 + Math.sin(time * 1.7 + i) * 0.08);
        ctx.beginPath();
        ctx.ellipse(cx, cy, Math.max(5, rx), 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  private drawAirStone(
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    backFloorY: number,
    frontFloorY: number,
    waterBackY: number
  ): void {
    const dx = this.getDiffuserX(tank);
    const dy = backFloorY + (frontFloorY - backFloorY) * 0.35;
    const tubeTopY = Math.max(4, waterBackY - 10);

    ctx.save();
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(dx, tubeTopY);
    ctx.lineTo(dx, dy);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(206, 224, 232, 0.7)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dx, tubeTopY);
    ctx.lineTo(dx, dy);
    ctx.stroke();

    this.drawIsoBox(ctx, dx, dy + 2, 6, 6, 4, '#92a1ab', '#6f7c85', '#4c565e', 1.2);
    ctx.restore();
  }

  /* --------------------------------------------------------------------------
   * 8 Distinct Tank Personalities (Low-Poly Isometric Models + 3 Upgrades)
   * ------------------------------------------------------------------------ */

  private drawPersonalityDecor(
    ctx: CanvasRenderingContext2D,
    tank: TankConfig,
    w: number,
    backFloorY: number,
    anchorY: number,
    waterFrontY: number,
    time: number
  ): void {
    const waterH = Math.max(20, anchorY - waterFrontY);
    const swaySpeed = getFlowSwaySpeed(tank.flow);
    const swayAmp = getFlowSwayAmp(tank.flow);
    const lvl = tank.upgradeLevel;
    const unit = Math.max(0.65, Math.min(2.1, Math.min(w, waterH * 1.4) / 140));

    switch (tank.decorTheme) {
      case 'sunken-boot': {
        // Lv1: Isometric mossy stone cubes + corner grass blades
        this.drawIsoBox(ctx, w * 0.26, anchorY + 2, 10 * unit, 9 * unit, 8 * unit, '#739166', '#5c7552', '#44573c');
        this.drawIsoBox(ctx, w * 0.34, anchorY + 3, 7 * unit, 7 * unit, 5 * unit, '#878177', '#6b665e', '#4d4943');
        this.drawRibbonPlant(ctx, w * 0.21, anchorY, Math.min(waterH * 0.4, 48 * unit), 3, time, swaySpeed, swayAmp, '#3a8c56', '#61ba78');

        // Lv2: Isometric Low-Poly Work Boot
        if (lvl >= 2) {
          this.drawIsoWorkBoot(ctx, w * 0.57, anchorY + 4, unit * 1.1);
        }

        // Lv3: Glowing isometric amber moss block + floating lily pad
        if (lvl >= 3) {
          this.drawNeonHalo(ctx, w * 0.58, anchorY - 12 * unit, 34 * unit, 'rgba(251, 191, 36, 0.26)');
          this.drawIsoCrystal(ctx, w * 0.78, anchorY + 2, 7 * unit, 16 * unit, '#ffe066', '#d4a12a', '#fbbf24');
        }
        break;
      }

      case 'neon-arcade': {
        // Lv1: Stepped isometric slate plinth
        this.drawIsoBox(ctx, w * 0.5, anchorY + 4, 44 * unit, 38 * unit, 7 * unit, '#64707d', '#49525c', '#333a42');
        this.drawIsoBox(ctx, w * 0.48, anchorY - 3 * unit, 28 * unit, 24 * unit, 5 * unit, '#778594', '#56616e', '#3c444d');

        // Lv2: Isometric 3D Neon Wave Sign mounted on back glass
        if (lvl >= 2) {
          this.drawIsoNeonSign(
            ctx,
            w * 0.5,
            backFloorY - waterH * 0.34,
            Math.min(w * 0.54, 150 * unit),
            Math.min(waterH * 0.42, 46 * unit),
            time,
            lvl >= 3
          );
        }

        // Lv3: Flanking Cyan & Pink Isometric Neon Pillars
        if (lvl >= 3) {
          this.drawNeonHalo(ctx, w * 0.32, anchorY - 4, 36 * unit, 'rgba(255, 79, 139, 0.24)');
          this.drawNeonHalo(ctx, w * 0.68, anchorY - 4, 36 * unit, 'rgba(61, 242, 255, 0.24)');
          this.drawIsoBox(ctx, w * 0.20, anchorY + 2, 5 * unit, 5 * unit, 26 * unit, '#ffc2dc', '#ff4f8b', '#b8285a');
          this.drawIsoBox(ctx, w * 0.80, anchorY + 2, 5 * unit, 5 * unit, 22 * unit, '#c4fbff', '#3df2ff', '#1b99a6');
        }
        break;
      }

      case 'ivory-skull': {
        // Lv1: Chiseled isometric basalt crystals
        this.drawIsoCrystal(ctx, w * 0.25, anchorY + 2, 9 * unit, 18 * unit, '#56626e', '#363e47');
        this.drawIsoCrystal(ctx, w * 0.77, anchorY + 3, 7 * unit, 14 * unit, '#56626e', '#363e47');

        // Lv2: Geometric Low-Poly Isometric Ivory Skull
        if (lvl >= 2) {
          this.drawIsoIvorySkull(ctx, w * 0.52, anchorY + 3, unit * 1.15, lvl >= 3, time);
        }

        // Lv3: Glowing Cyan Isometric Crystals flanking the skull
        if (lvl >= 3) {
          this.drawIsoCrystal(ctx, w * 0.33, anchorY + 3, 6 * unit, 20 * unit, '#96f7ff', '#2ac8d9', '#3df2ff');
          this.drawIsoCrystal(ctx, w * 0.71, anchorY + 2, 5 * unit, 16 * unit, '#96f7ff', '#2ac8d9', '#3df2ff');
        }
        break;
      }

      case 'driftwood-arch': {
        // Lv1: Isometric stone slab + sparse corner grass
        this.drawIsoBox(ctx, w * 0.3, anchorY + 3, 20 * unit, 16 * unit, 6 * unit, '#8c867c', '#6b665e', '#4f4b45');
        this.drawRibbonPlant(ctx, w * 0.84, anchorY, Math.min(waterH * 0.45, 52 * unit), 3, time, swaySpeed, swayAmp, '#3a8c56', '#61ba78');

        // Lv2: 3D Isometric Timber / Driftwood Bridge Arch
        if (lvl >= 2) {
          this.drawIsoDriftwoodBridge(ctx, w * 0.5, anchorY + 4, unit * 1.15, lvl >= 3);
        }

        // Lv3: Tall left Vallisneria ribbons (center swim tunnel stays open!)
        if (lvl >= 3) {
          this.drawRibbonPlant(ctx, w * 0.19, anchorY, Math.min(waterH * 0.7, 82 * unit), 4, time + 0.8, swaySpeed, swayAmp, '#2e784a', '#54b371');
        }
        break;
      }

      case 'neon-lantern': {
        // Lv1: Stacked isometric slate blocks
        this.drawIsoBox(ctx, w * 0.5, anchorY + 4, 18 * unit, 18 * unit, 6 * unit, '#65717d', '#49525c', '#323840');
        this.drawIsoBox(ctx, w * 0.5, anchorY - 2 * unit, 12 * unit, 12 * unit, 5 * unit, '#768491', '#56616e', '#3c444d');

        // Lv2: Vertical Isometric Neon Beacon Prism
        if (lvl >= 2) {
          this.drawIsoVerticalNeonBeacon(
            ctx,
            w * 0.5,
            anchorY - 7 * unit,
            Math.min(waterH * 0.68, 155),
            unit,
            time,
            lvl >= 3
          );
        }

        // Lv3: Slender kelp blade spiraling beside beacon
        if (lvl >= 3) {
          this.drawRibbonPlant(ctx, w * 0.28, anchorY + 1, Math.min(waterH * 0.6, 110), 2, time, swaySpeed, swayAmp * 1.1, '#2d6d68', '#48aba1');
        }
        break;
      }

      case 'horned-skull': {
        // Lv1: Isometric sandstone ruin block
        this.drawIsoBox(ctx, w * 0.52, anchorY + 4, 28 * unit, 24 * unit, 6 * unit, '#c4b497', '#9c8e74', '#756a56');

        // Lv2: Geometric Isometric Horned Fossil Skull
        if (lvl >= 2) {
          this.drawIsoHornedSkull(ctx, w * 0.52, anchorY - 1 * unit, unit * 1.12);
        }

        // Lv3: Warm Isometric Amber Cube Lantern + crimson sprig
        if (lvl >= 3) {
          this.drawNeonHalo(ctx, w * 0.28, anchorY - 6 * unit, 32 * unit, 'rgba(251, 146, 60, 0.28)');
          this.drawIsoBox(ctx, w * 0.28, anchorY + 2, 7 * unit, 7 * unit, 9 * unit, '#ffe28a', '#f59e0b', '#b45309');
          this.drawRibbonPlant(ctx, w * 0.79, anchorY + 1, Math.min(waterH * 0.42, 50 * unit), 3, time, swaySpeed, swayAmp, '#8f3742', '#c95562');
        }
        break;
      }

      case 'neon-tray': {
        // Lv1: Low isometric ceramic reef slab
        this.drawIsoBox(ctx, w * 0.5, anchorY + 3, 34 * unit, 30 * unit, 4 * unit, '#83919e', '#5d6975', '#424b54');

        // Lv2: Submerged Horizontal Isometric Lime-Cyan Neon Bar
        if (lvl >= 2) {
          this.drawIsoHorizontalNeonBar(
            ctx,
            w * 0.5,
            backFloorY - Math.max(7, waterH * 0.34),
            Math.min(w * 0.6, 118),
            unit,
            time,
            '#52ffb8'
          );
        }

        // Lv3: Low-poly Isometric Neon Coral Prisms
        if (lvl >= 3) {
          this.drawIsoBox(ctx, w * 0.34, anchorY + 1, 6 * unit, 6 * unit, 11 * unit, '#a8ffe0', '#4dffb8', '#1ca872');
          this.drawIsoBox(ctx, w * 0.65, anchorY + 1, 5 * unit, 5 * unit, 9 * unit, '#ffc2e6', '#ff73c3', '#b83982');
        }
        break;
      }

      case 'garage-wreck': {
        // Lv1: Isometric red clay brick + moss cube
        this.drawIsoBox(ctx, w * 0.24, anchorY + 3, 14 * unit, 9 * unit, 7 * unit, '#c7694e', '#a34e37', '#783624');
        this.drawIsoBox(ctx, w * 0.33, anchorY + 4, 6 * unit, 6 * unit, 5 * unit, '#6cb86e', '#4b8f4d', '#346636');

        // Lv2: 3D Isometric Steel Exhaust Pipe Tunnel
        if (lvl >= 2) {
          this.drawIsoGaragePipe(ctx, w * 0.54, anchorY + 4, unit * 1.15);
        }

        // Lv3: Warm Coral-Orange Neon Bar + corner sword leaf
        if (lvl >= 3) {
          this.drawIsoHorizontalNeonBar(
            ctx,
            w * 0.76,
            backFloorY - Math.max(10, waterH * 0.4),
            Math.min(w * 0.22, 68),
            unit * 0.85,
            time,
            '#ff6b4a'
          );
          this.drawBroadLeafRosette(ctx, w * 0.16, anchorY + 1, Math.min(waterH * 0.45, 42 * unit), time, swaySpeed, swayAmp * 0.7);
        }
        break;
      }
    }
  }

  /* --------------------------------------------------------------------------
   * Cool Basic-Geometry Isometric Props
   * ------------------------------------------------------------------------ */

  private drawIsoWorkBoot(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    s: number
  ): void {
    ctx.save();
    // Contact shadow
    ctx.fillStyle = 'rgba(18, 15, 13, 0.38)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 1, 24 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Isometric rubber lug sole (elongated cuboid)
    this.drawIsoBox(ctx, cx, baseY, 12 * s, 20 * s, 5 * s, '#4a3529', '#36261d', '#241912');

    // Isometric leather toe box
    this.drawIsoBox(ctx, cx + 6 * s, baseY - 5 * s, 10 * s, 13 * s, 9 * s, '#b8764b', '#915732', '#6b3e22');

    // Isometric upright ankle shaft stacked on heel
    this.drawIsoBox(ctx, cx - 5 * s, baseY - 5 * s, 10 * s, 10 * s, 23 * s, '#a6663f', '#874f2d', '#5e351c');

    // Dark hollow cuff top diamond (for tiny fish)
    ctx.fillStyle = '#13171a';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.2;
    const cuffY = baseY - 28 * s;
    ctx.beginPath();
    ctx.moveTo(cx - 5 * s, cuffY - 2 * s);
    ctx.lineTo(cx - 12 * s, cuffY - 4.5 * s);
    ctx.lineTo(cx - 5 * s, cuffY - 7 * s);
    ctx.lineTo(cx + 2 * s, cuffY - 4.5 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crisp tan lace bars on front-right shaft
    ctx.strokeStyle = '#f0dbb2';
    ctx.lineWidth = Math.max(1.2, 1.5 * s);
    for (let i = 0; i < 3; i++) {
      const ly = baseY - (14 + i * 4.5) * s;
      ctx.beginPath();
      ctx.moveTo(cx - 2 * s, ly);
      ctx.lineTo(cx + 3 * s, ly - 1.8 * s);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawIsoIvorySkull(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    s: number,
    glowingEyes: boolean,
    time: number
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 15, 13, 0.36)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 1, 18 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Lower jaw / teeth block
    this.drawIsoBox(ctx, cx, baseY, 10 * s, 10 * s, 6 * s, '#ebe2d1', '#d4c8b2', '#ada08b');
    // Main cranium block (slightly wider)
    this.drawIsoBox(ctx, cx, baseY - 6 * s, 13 * s, 13 * s, 14 * s, '#f2ebdc', '#ded3bf', '#b8ab94');

    // Isometric eye sockets (one on left face, one on right face, or both forward)
    ctx.fillStyle = '#11161a';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1;

    // Left eye socket (on left face)
    ctx.beginPath();
    ctx.roundRect(cx - 9.5 * s, baseY - 16 * s, 5 * s, 5 * s, 1);
    ctx.fill();
    ctx.stroke();

    // Right eye socket (on right face)
    ctx.beginPath();
    ctx.roundRect(cx + 3.5 * s, baseY - 16.5 * s, 4.8 * s, 5 * s, 1);
    ctx.fill();
    ctx.stroke();

    if (glowingEyes) {
      const pulse = 0.75 + Math.sin(time * 3) * 0.25;
      ctx.save();
      ctx.shadowColor = '#3df2ff';
      ctx.shadowBlur = 10;
      ctx.fillStyle = `rgba(110, 248, 255, ${pulse})`;
      ctx.fillRect(cx - 8 * s, baseY - 14.5 * s, 2.2 * s, 2.2 * s);
      ctx.fillRect(cx + 4.8 * s, baseY - 15 * s, 2.2 * s, 2.2 * s);
      ctx.restore();
    }

    // Teeth slits on jaw front corner
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 3.5 * s, baseY - 4 * s);
    ctx.lineTo(cx - 3.5 * s, baseY - 1 * s);
    ctx.moveTo(cx + 3 * s, baseY - 4 * s);
    ctx.lineTo(cx + 3 * s, baseY - 1 * s);
    ctx.stroke();

    ctx.restore();
  }

  private drawIsoHornedSkull(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    s: number
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 15, 13, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 1, 22 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Snout front block
    this.drawIsoBox(ctx, cx + 4 * s, baseY, 9 * s, 11 * s, 8 * s, '#ebe0cc', '#d4c6ae', '#b0a189');
    // Broad brow block
    this.drawIsoBox(ctx, cx - 2 * s, baseY - 4 * s, 13 * s, 13 * s, 10 * s, '#f2e8d5', '#ddd0b8', '#baa990');

    // Geometric Isometric Horns (segmented crisp prisms!)
    this.drawIsoCrystal(ctx, cx - 16 * s, baseY - 11 * s, 4.5 * s, 16 * s, '#e3d5bc', '#b5a488');
    this.drawIsoCrystal(ctx, cx + 13 * s, baseY - 13 * s, 4.5 * s, 16 * s, '#e3d5bc', '#b5a488');

    // Dark recessed sockets
    ctx.fillStyle = '#14171a';
    ctx.fillRect(cx - 9 * s, baseY - 12 * s, 4 * s, 3.5 * s);
    ctx.fillRect(cx + 2 * s, baseY - 12.5 * s, 4 * s, 3.5 * s);

    ctx.restore();
  }

  private drawIsoDriftwoodBridge(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    s: number,
    withMoss: boolean
  ): void {
    ctx.save();
    // Left & right support pillars forming a clean swim-through tunnel
    this.drawIsoBox(ctx, cx - 18 * s, baseY, 8 * s, 8 * s, 22 * s, '#9c6c46', '#7a5132', '#593922');
    this.drawIsoBox(ctx, cx + 18 * s, baseY - 4 * s, 8 * s, 8 * s, 22 * s, '#9c6c46', '#7a5132', '#593922');

    // Top horizontal driftwood cross-beam
    this.drawIsoBox(ctx, cx - 2 * s, baseY - 20 * s, 20 * s, 24 * s, 8 * s, '#ad784e', '#875937', '#613e24');

    if (withMoss) {
      // Crisp isometric moss blocks sitting on the bridge top
      this.drawIsoBox(ctx, cx - 4 * s, baseY - 28 * s, 10 * s, 11 * s, 4 * s, '#75c977', '#4e9c58', '#36733e');
      this.drawIsoBox(ctx, cx + 8 * s, baseY - 29 * s, 6 * s, 7 * s, 3 * s, '#85d687', '#58ab62', '#3c7a44');
    }
    ctx.restore();
  }

  private drawIsoGaragePipe(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    s: number
  ): void {
    ctx.save();
    ctx.fillStyle = 'rgba(18, 15, 13, 0.35)';
    ctx.beginPath();
    ctx.ellipse(cx, baseY + 1, 28 * s, 7 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy octagonal/boxy isometric steel pipe body
    this.drawIsoBox(ctx, cx, baseY, 13 * s, 26 * s, 18 * s, '#9aa6b2', '#707b85', '#4c545c');

    // Steel flange collar on the front-left mouth
    this.drawIsoBox(ctx, cx - 9 * s, baseY + 1, 5 * s, 13 * s, 20 * s, '#aebac7', '#838f9c', '#58626b');

    // Hollow dark swim-through pipe bore on left face
    ctx.fillStyle = '#111518';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(cx - 11 * s, baseY - 10 * s, 4.8 * s, 7 * s, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rust accent patch on top face
    ctx.fillStyle = '#a85532';
    ctx.beginPath();
    ctx.ellipse(cx + 8 * s, baseY - 22 * s, 6 * s, 2.5 * s, -0.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawIsoNeonSign(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    w: number,
    h: number,
    time: number,
    boosted: boolean
  ): void {
    const pulse = 0.85 + Math.sin(time * 2.6) * 0.15;
    ctx.save();

    // Backing acrylic slab
    ctx.fillStyle = 'rgba(14, 18, 24, 0.78)';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.5, cy - h * 0.5, w, h, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.shadowColor = '#ff4f8b';
    ctx.shadowBlur = boosted ? 14 * pulse : 8 * pulse;
    ctx.strokeStyle = '#ff6aa0';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(cx - w * 0.44, cy - h * 0.38, w * 0.88, h * 0.76, 3);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.shadowColor = '#3df2ff';
    ctx.shadowBlur = boosted ? 14 * pulse : 9 * pulse;
    ctx.strokeStyle = '#8ef8ff';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.34, cy + h * 0.08);
    ctx.lineTo(cx - w * 0.12, cy - h * 0.18);
    ctx.lineTo(cx + w * 0.12, cy + h * 0.18);
    ctx.lineTo(cx + w * 0.34, cy - h * 0.08);
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  private drawIsoVerticalNeonBeacon(
    ctx: CanvasRenderingContext2D,
    cx: number,
    baseY: number,
    rodH: number,
    s: number,
    time: number,
    hasRing: boolean
  ): void {
    const pulse = 0.85 + Math.sin(time * 2.4) * 0.15;
    ctx.save();

    this.drawNeonHalo(ctx, cx, baseY - rodH * 0.5, rodH * 0.45, 'rgba(176, 102, 255, 0.24)');

    // Isometric glowing prism core
    ctx.save();
    ctx.shadowColor = '#b066ff';
    ctx.shadowBlur = 12 * pulse;
    this.drawIsoBox(ctx, cx, baseY - 3 * s, 4 * s, 4 * s, rodH - 8 * s, '#f2d9ff', '#cf96ff', '#9c52e0', 1.1);
    ctx.restore();

    // Top steel cap
    this.drawIsoBox(ctx, cx, baseY - rodH + 5 * s, 6 * s, 6 * s, 4 * s, '#65717d', '#49525c', '#323840', 1.2);

    if (hasRing) {
      ctx.save();
      ctx.shadowColor = '#52e3ff';
      ctx.shadowBlur = 10;
      ctx.strokeStyle = '#8ef3ff';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - rodH * 0.52, 13 * s, 5 * s, -0.15, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  private drawIsoHorizontalNeonBar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    barW: number,
    s: number,
    time: number,
    color: string
  ): void {
    const pulse = 0.85 + Math.sin(time * 2.8) * 0.15;
    ctx.save();

    this.drawNeonHalo(
      ctx,
      cx,
      cy,
      barW * 0.42,
      color === '#ff6b4a' ? 'rgba(255, 107, 74, 0.24)' : 'rgba(82, 255, 184, 0.22)'
    );

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 * pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - barW * 0.46, cy);
    ctx.lineTo(cx + barW * 0.46, cy);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    this.drawIsoBox(ctx, cx - barW * 0.47, cy + 3, 3.5 * s, 3.5 * s, 5 * s, '#5b6670', '#3d454d', '#282d33', 1);
    this.drawIsoBox(ctx, cx + barW * 0.47, cy + 3, 3.5 * s, 3.5 * s, 5 * s, '#5b6670', '#3d454d', '#282d33', 1);

    ctx.restore();
  }

  private drawNeonHalo(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    radius: number,
    color: string
  ): void {
    ctx.save();
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawRibbonPlant(
    ctx: CanvasRenderingContext2D,
    baseX: number,
    baseY: number,
    height: number,
    blades: number,
    time: number,
    swaySpeed: number,
    swayAmp: number,
    darkColor: string,
    lightColor: string
  ): void {
    ctx.save();
    for (let i = 0; i < blades; i++) {
      const spread = (i - (blades - 1) * 0.5) * 6;
      const bladeH = height * (0.72 + ((i * 37) % 10) * 0.03);
      const sway = Math.sin(time * swaySpeed + i * 0.9) * swayAmp;
      const tipX = baseX + spread * 1.3 + sway;
      const tipY = baseY - bladeH;

      ctx.fillStyle = i % 2 === 0 ? lightColor : darkColor;
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(baseX + spread * 0.35 - 2.2, baseY);
      ctx.quadraticCurveTo(
        baseX + spread * 0.65 + sway * 0.4,
        baseY - bladeH * 0.55,
        tipX,
        tipY
      );
      ctx.quadraticCurveTo(
        baseX + spread * 0.65 + 4 + sway * 0.4,
        baseY - bladeH * 0.5,
        baseX + spread * 0.35 + 2.2,
        baseY
      );
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawBroadLeafRosette(
    ctx: CanvasRenderingContext2D,
    baseX: number,
    baseY: number,
    height: number,
    time: number,
    swaySpeed: number,
    swayAmp: number
  ): void {
    ctx.save();
    const angles = [-0.55, 0, 0.55];
    angles.forEach((ang, idx) => {
      const sway = Math.sin(time * swaySpeed + idx) * (swayAmp * 0.02);
      ctx.save();
      ctx.translate(baseX, baseY);
      ctx.rotate(ang + sway);

      const leafLen = height * (idx === 1 ? 1.0 : 0.8);
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -leafLen * 0.45);
      ctx.stroke();

      ctx.fillStyle = idx % 2 === 0 ? '#3f8f54' : '#58b36d';
      ctx.strokeStyle = INK_COLOR;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(0, -leafLen * 0.72, 4.8, leafLen * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  private drawIsoFloatingPad(
    ctx: CanvasRenderingContext2D,
    px: number,
    waterFrontY: number,
    time: number
  ): void {
    const waveY = waterFrontY + this.getSurfaceOffsetAtNorm(0.72);
    const sway = Math.sin(time * 1.8) * 2;
    ctx.save();
    ctx.strokeStyle = 'rgba(218, 240, 198, 0.65)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px - 1, waveY + 1);
    ctx.quadraticCurveTo(px - 2 + sway, waveY + 9, px + sway, waveY + 15);
    ctx.stroke();

    // Geometric hexagonal pad
    ctx.fillStyle = '#5eb863';
    ctx.strokeStyle = INK_COLOR;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(px - 8, waveY);
    ctx.lineTo(px - 4, waveY - 3);
    ctx.lineTo(px + 4, waveY - 3);
    ctx.lineTo(px + 8, waveY);
    ctx.lineTo(px + 4, waveY + 3);
    ctx.lineTo(px - 4, waveY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private traceSurfaceCurve(
    ctx: CanvasRenderingContext2D,
    baseTopY: number,
    w: number
  ): void {
    const step = w / (this.nodeCount - 1);
    ctx.moveTo(0, baseTopY + this.nodes[0].y);
    for (let i = 0; i < this.nodeCount - 1; i++) {
      const x1 = i * step;
      const y1 = baseTopY + this.nodes[i].y;
      const x2 = (i + 1) * step;
      const y2 = baseTopY + this.nodes[i + 1].y;
      const midX = (x1 + x2) * 0.5;
      const midY = (y1 + y2) * 0.5;
      ctx.quadraticCurveTo(x1, y1, midX, midY);
    }
    ctx.lineTo(w, baseTopY + this.nodes[this.nodeCount - 1].y);
  }

  private traceReverseSurfaceCurve(
    ctx: CanvasRenderingContext2D,
    baseTopY: number,
    w: number
  ): void {
    const step = w / (this.nodeCount - 1);
    for (let i = this.nodeCount - 1; i >= 0; i--) {
      ctx.lineTo(i * step, baseTopY + this.nodes[i].y);
    }
  }

  private traceIsometricWaterClip(
    ctx: CanvasRenderingContext2D,
    waterFrontY: number,
    waterBackY: number,
    isoInsetX: number,
    w: number,
    h: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(0, waterFrontY + this.nodes[0].y);
    ctx.lineTo(isoInsetX, waterBackY);
    ctx.lineTo(w - isoInsetX, waterBackY);
    ctx.lineTo(w, waterFrontY + this.nodes[this.nodeCount - 1].y);
    ctx.lineTo(w + 2, h + 2);
    ctx.lineTo(-2, h + 2);
    ctx.closePath();
  }

  private drawCelGlassOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ): void {
    ctx.save();

    const warmCorner = ctx.createLinearGradient(0, 0, w * 0.45, h * 0.45);
    warmCorner.addColorStop(0, 'rgba(255, 224, 150, 0.14)');
    warmCorner.addColorStop(1, 'rgba(255, 224, 150, 0)');
    ctx.fillStyle = warmCorner;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = 'rgba(255, 250, 240, 0.11)';
    ctx.beginPath();
    ctx.moveTo(w * 0.14, 0);
    ctx.lineTo(w * 0.23, 0);
    ctx.lineTo(w * 0.08, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = 'rgba(186, 236, 226, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1.5, 1.5, w - 3, h - 3);

    ctx.restore();
  }
}

function getBubbleRate(aeration: AerationLevel): number {
  if (aeration === 'turbo') return 17;
  if (aeration === 'gentle') return 6;
  return 0;
}

function getFlowSwaySpeed(flow: FlowLevel): number {
  if (flow === 'current') return 2.9;
  if (flow === 'breeze') return 1.9;
  return 1.05;
}

function getFlowSwayAmp(flow: FlowLevel): number {
  if (flow === 'current') return 6.0;
  if (flow === 'breeze') return 3.8;
  return 2.0;
}
