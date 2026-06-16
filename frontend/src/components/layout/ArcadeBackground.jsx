import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

const PALETTE = {
  pink: '#ff66aa',
  purple: '#7b2cbf',
  cyan: '#00e5ff',
};

const PALETTE_VALUES = Object.values(PALETTE);
const SHAPE_COUNT = 55;
const REPULSION_RADIUS = 160;
const REPULSION_STRENGTH = 1.4;
const RESIZE_DEBOUNCE_MS = 150;
const RETURN_EASE = 0.04;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function isArcadeActive() {
  return (
    document.documentElement.classList.contains('theme-arcade')
    || document.body.classList.contains('theme-arcade')
  );
}

function createShape(width, height) {
  const isTriangle = Math.random() > 0.45;
  const driftAngle = randomBetween(0, Math.PI * 2);
  const speed = randomBetween(0.12, 0.38);

  return {
    type: isTriangle ? 'triangle' : 'circle',
    x: randomBetween(0, width),
    y: randomBetween(0, height),
    vx: Math.cos(driftAngle) * speed,
    vy: Math.sin(driftAngle) * speed,
    baseVx: Math.cos(driftAngle) * speed,
    baseVy: Math.sin(driftAngle) * speed,
    scale: randomBetween(0.65, 1.35),
    size: randomBetween(14, 38),
    opacity: randomBetween(0.06, 0.2),
    color: PALETTE_VALUES[Math.floor(Math.random() * PALETTE_VALUES.length)],
    rotation: randomBetween(0, Math.PI * 2),
    rotationSpeed: randomBetween(-0.004, 0.004),
  };
}

function drawTriangle(ctx, shape) {
  const radius = shape.size * shape.scale * 0.5;

  ctx.save();
  ctx.translate(shape.x, shape.y);
  ctx.rotate(shape.rotation);
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(radius * 0.866, radius * 0.5);
  ctx.lineTo(-radius * 0.866, radius * 0.5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawCircle(ctx, shape) {
  const radius = shape.size * shape.scale * 0.5;

  ctx.beginPath();
  ctx.arc(shape.x, shape.y, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function updateShape(shape, width, height, mouseX, mouseY) {
  const dx = shape.x - mouseX;
  const dy = shape.y - mouseY;
  const distSq = dx * dx + dy * dy;
  const radiusSq = REPULSION_RADIUS * REPULSION_RADIUS;

  if (distSq < radiusSq && distSq > 0.01) {
    const dist = Math.sqrt(distSq);
    const force = (1 - dist / REPULSION_RADIUS) * REPULSION_STRENGTH;
    shape.vx += (dx / dist) * force;
    shape.vy += (dy / dist) * force;
  }

  shape.vx += (shape.baseVx - shape.vx) * RETURN_EASE;
  shape.vy += (shape.baseVy - shape.vy) * RETURN_EASE;

  shape.x += shape.vx;
  shape.y += shape.vy;
  shape.rotation += shape.rotationSpeed;

  const padding = shape.size * shape.scale;

  if (shape.x < -padding) shape.x = width + padding;
  if (shape.x > width + padding) shape.x = -padding;
  if (shape.y < -padding) shape.y = height + padding;
  if (shape.y > height + padding) shape.y = -padding;
}

export default function ArcadeBackground() {
  const { themeClass } = useTheme();
  const canvasRef = useRef(null);
  const shapesRef = useRef([]);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const frameRef = useRef(null);
  const resizeTimerRef = useRef(null);
  const viewportRef = useRef({ width: 0, height: 0, dpr: 1 });

  const isArcade = themeClass === 'theme-arcade';

  useEffect(() => {
    if (!isArcade) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const syncCanvasSize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;

      viewportRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initShapes = () => {
      const { width, height } = viewportRef.current;
      shapesRef.current = Array.from({ length: SHAPE_COUNT }, () => createShape(width, height));
    };

    const handleResize = () => {
      clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(() => {
        syncCanvasSize();
        initShapes();
      }, RESIZE_DEBOUNCE_MS);
    };

    const handleMouseMove = (event) => {
      mouseRef.current = { x: event.clientX, y: event.clientY };
    };

    const render = () => {
      const { width, height } = viewportRef.current;
      const { x: mouseX, y: mouseY } = mouseRef.current;

      if (!isArcadeActive()) {
        ctx.clearRect(0, 0, width, height);
        frameRef.current = requestAnimationFrame(render);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      ctx.lineWidth = 1.25;
      ctx.shadowBlur = 6;

      for (const shape of shapesRef.current) {
        updateShape(shape, width, height, mouseX, mouseY);
        ctx.globalAlpha = shape.opacity;
        ctx.strokeStyle = shape.color;
        ctx.shadowColor = shape.color;

        if (shape.type === 'triangle') {
          drawTriangle(ctx, shape);
        } else {
          drawCircle(ctx, shape);
        }
      }

      ctx.shadowBlur = 0;

      ctx.globalAlpha = 1;
      frameRef.current = requestAnimationFrame(render);
    };

    syncCanvasSize();
    initShapes();

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    frameRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      clearTimeout(resizeTimerRef.current);

      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      shapesRef.current = [];
    };
  }, [isArcade]);

  if (!isArcade) return null;

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      style={{ top: 0, left: 0 }}
      aria-hidden
    />
  );
}
