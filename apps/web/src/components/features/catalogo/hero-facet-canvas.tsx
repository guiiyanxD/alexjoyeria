'use client';

import { useTheme } from 'next-themes';
import { useEffect, useRef } from 'react';

interface Point {
  x: number;
  y: number;
}

interface Shard {
  p1: Point;
  p2: Point;
  p3: Point;
  cx: number;
  cy: number;
  hue: number;
  baseSat: number;
  baseLight: number;
  nx: number;
  ny: number;
  nz: number;
}

// 5 matices de la familia dorada (Champán 42°, Oro 36°, Ámbar 28°, Cobre 18°, Oro Rosa 8°)
const GOLD_HUES = [42, 36, 28, 18, 8];

function smoothstep(min: number, max: number, value: number): number {
  const x = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return x * x * (3 - 2 * x);
}

export function HeroFacetCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let animFrameId = 0;
    let isVisible = true;
    let width = 0;
    let height = 0;
    let shards: Shard[] = [];

    // Pointer state
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let isHovering = false;
    let hoverIntensity = 0.4;
    let time = 0;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isDark = resolvedTheme === 'dark';

    function generateShards(w: number, h: number) {
      const cols = Math.max(6, Math.round(w / 80));
      const rows = Math.max(4, Math.round(h / 70));
      const cellW = w / cols;
      const cellH = h / rows;

      const points: Point[][] = [];
      for (let r = 0; r <= rows; r++) {
        points[r] = [];
        for (let c = 0; c <= cols; c++) {
          const jitterX = (Math.random() - 0.5) * cellW * 0.75;
          const jitterY = (Math.random() - 0.5) * cellH * 0.75;
          const x = c === 0 ? 0 : c === cols ? w : c * cellW + jitterX;
          const y = r === 0 ? 0 : r === rows ? h : r * cellH + jitterY;
          points[r]![c] = { x, y };
        }
      }

      const generated: Shard[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pTopLeft = points[r]![c]!;
          const pTopRight = points[r]![c + 1]!;
          const pBottomLeft = points[r + 1]![c]!;
          const pBottomRight = points[r + 1]![c + 1]!;

          const makeShard = (p1: Point, p2: Point, p3: Point): Shard => {
            const cx = (p1.x + p2.x + p3.x) / 3;
            const cy = (p1.y + p2.y + p3.y) / 3;
            const hue = GOLD_HUES[Math.floor(Math.random() * GOLD_HUES.length)]!;
            const baseSat = isDark ? 25 + Math.random() * 20 : 35 + Math.random() * 25;
            const baseLight = isDark ? 12 + Math.random() * 10 : 86 + Math.random() * 8;

            // Vector normal aleatorio orientado ligeramente hacia el espectador
            const angle = Math.random() * Math.PI * 2;
            const tilt = 0.3 + Math.random() * 0.5;
            const nx = Math.cos(angle) * tilt;
            const ny = Math.sin(angle) * tilt;
            const nz = Math.sqrt(Math.max(0.1, 1 - nx * nx - ny * ny));

            return { p1, p2, p3, cx, cy, hue, baseSat, baseLight, nx, ny, nz };
          };

          // Triangulación alternativa para facetas orgánicas
          if ((r + c) % 2 === 0) {
            generated.push(makeShard(pTopLeft, pTopRight, pBottomLeft));
            generated.push(makeShard(pTopRight, pBottomRight, pBottomLeft));
          } else {
            generated.push(makeShard(pTopLeft, pTopRight, pBottomRight));
            generated.push(makeShard(pTopLeft, pBottomRight, pBottomLeft));
          }
        }
      }

      shards = generated;
    }

    function resize() {
      if (!canvas || !container) return;
      const rect = container.getBoundingClientRect();
      width = rect.width;
      height = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.scale(dpr, dpr);

      generateShards(width, height);
      targetX = width / 2;
      targetY = height / 2;
      currentX = targetX;
      currentY = targetY;
    }

    resize();
    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion && isVisible && !animFrameId) {
        animFrameId = requestAnimationFrame(render);
      }
    });
    resizeObserver.observe(container);

    const targetEl = container.parentElement ?? container;

    const intersectionObserver = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const wasVisible = isVisible;
      isVisible = entry.isIntersecting;
      if (!isVisible && animFrameId) {
        cancelAnimationFrame(animFrameId);
        animFrameId = 0;
      } else if (isVisible && !wasVisible && !prefersReducedMotion && !animFrameId) {
        animFrameId = requestAnimationFrame(render);
      }
    });
    intersectionObserver.observe(container);

    // Mouse & Touch tracking en el contenedor Hero padre (el canvas usa pointer-events-none)
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetX = e.clientX - rect.left;
      targetY = e.clientY - rect.top;
      isHovering = true;
    };

    const handlePointerLeave = () => {
      isHovering = false;
    };

    targetEl.addEventListener('pointermove', handlePointerMove, { passive: true });
    targetEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });

    function render() {
      animFrameId = 0;
      if (!isVisible) {
        return;
      }

      time += 0.015;

      // Movimiento suave del haz (lerp .2)
      if (isHovering) {
        hoverIntensity += (1.0 - hoverIntensity) * 0.1;
      } else {
        hoverIntensity += (0.4 - hoverIntensity) * 0.05;
        // Órbita Lissajous sutil cuando no hay interacción
        if (!prefersReducedMotion) {
          targetX = width / 2 + Math.cos(time * 0.7) * (width * 0.28);
          targetY = height / 2 + Math.sin(time * 0.9) * (height * 0.22);
        }
      }

      currentX += (targetX - currentX) * 0.2;
      currentY += (targetY - currentY) * 0.2;

      ctx!.clearRect(0, 0, width, height);

      const beamRadius = Math.min(width, height) * 0.42;

      // Dibujar cada faceta de cristal
      for (let i = 0; i < shards.length; i++) {
        const shard = shards[i]!;
        const dx = currentX - shard.cx;
        const dy = currentY - shard.cy;
        const dist = Math.hypot(dx, dy);

        // Atenuación suave según distancia al foco
        const falloff = 1 - smoothstep(0, beamRadius, dist);
        const litFactor = falloff * hoverIntensity;

        // Cálculo de reflejo especular (glint) con cos^6
        const lx = dist > 0 ? dx / dist : 0;
        const ly = dist > 0 ? dy / dist : 0;
        const lz = 0.7; // haz ligeramente angular
        const dot = Math.max(0, shard.nx * lx + shard.ny * ly + shard.nz * lz);
        const glint = Math.pow(dot, 6) * litFactor;

        let sat = shard.baseSat;
        let light = shard.baseLight;

        if (isDark) {
          // En modo oscuro se ilumina hacia oro cálido radiante
          sat = Math.min(95, shard.baseSat + litFactor * 50);
          light = Math.min(72, shard.baseLight + litFactor * 35 + glint * 30);
        } else {
          // En modo claro las facetas iluminadas profundizan su color champán en lugar de lavarse a blanco
          sat = Math.min(85, shard.baseSat + litFactor * 35);
          light = Math.max(54, shard.baseLight - litFactor * 24 + glint * 15);
        }

        const alpha = isDark ? 0.45 + litFactor * 0.45 : 0.4 + litFactor * 0.35;

        ctx!.beginPath();
        ctx!.moveTo(shard.p1.x, shard.p1.y);
        ctx!.lineTo(shard.p2.x, shard.p2.y);
        ctx!.lineTo(shard.p3.x, shard.p3.y);
        ctx!.closePath();

        ctx!.fillStyle = `hsla(${shard.hue}, ${sat}%, ${light}%, ${alpha})`;
        ctx!.fill();

        // Aristas facetadas con reflejo fino
        const edgeAlpha = isDark ? 0.15 + litFactor * 0.35 : 0.12 + litFactor * 0.28;
        ctx!.strokeStyle = `hsla(${shard.hue}, ${sat + 15}%, ${isDark ? light + 10 : light - 10}%, ${edgeAlpha})`;
        ctx!.lineWidth = 0.75;
        ctx!.stroke();
      }

      // Resplandor cálido central muy sutil sin sombras grises
      if (hoverIntensity > 0.05) {
        const glowGrad = ctx!.createRadialGradient(
          currentX,
          currentY,
          0,
          currentX,
          currentY,
          beamRadius * 0.85,
        );
        const glowColor = isDark
          ? `rgba(240, 203, 110, ${0.12 * hoverIntensity})`
          : `rgba(201, 143, 46, ${0.08 * hoverIntensity})`;
        glowGrad.addColorStop(0, glowColor);
        glowGrad.addColorStop(1, 'transparent');

        ctx!.fillStyle = glowGrad;
        ctx!.fillRect(0, 0, width, height);
      }

      if (isVisible && !prefersReducedMotion) {
        animFrameId = requestAnimationFrame(render);
      }
    }

    animFrameId = requestAnimationFrame(render);

    return () => {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      targetEl.removeEventListener('pointermove', handlePointerMove);
      targetEl.removeEventListener('pointerleave', handlePointerLeave);
    };
  }, [resolvedTheme]);

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="h-full w-full opacity-90 transition-opacity duration-700" />
    </div>
  );
}
