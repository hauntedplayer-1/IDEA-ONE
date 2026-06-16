import { useEffect, useRef } from 'react';
import { useTheme } from '../../context/ThemeContext';

const LERP = 0.15;
const SIZE_PX = 28;

function lerp(current, target, factor) {
  return current + (target - current) * factor;
}

export default function VibeCursor() {
  const { themeClass } = useTheme();
  const cursorRef = useRef(null);
  const position = useRef({ x: 0, y: 0 });
  const target = useRef({ x: 0, y: 0 });
  const frameRef = useRef(null);

  const isArcade = themeClass === 'theme-arcade';

  useEffect(() => {
    if (!isArcade) return undefined;

    const handleMove = (event) => {
      target.current = { x: event.clientX, y: event.clientY };
    };

    const tick = () => {
      position.current = {
        x: lerp(position.current.x, target.current.x, LERP),
        y: lerp(position.current.y, target.current.y, LERP),
      };

      const node = cursorRef.current;
      if (node) {
        node.style.transform = `translate3d(${position.current.x}px, ${position.current.y}px, 0) translate(-50%, -50%)`;
      }

      frameRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', handleMove);
    frameRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [isArcade]);

  if (!isArcade) return null;

  return (
    <div
      ref={cursorRef}
      className="vibe-cursor pointer-events-none fixed left-0 top-0 z-[9999] rounded-full"
      style={{
        width: SIZE_PX,
        height: SIZE_PX,
        background: 'rgba(255, 102, 170, 0.18)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        border: '1px solid rgba(255, 102, 170, 0.45)',
        boxShadow:
          '0 0 14px rgba(255,102,170,0.55), 0 0 28px rgba(255,102,170,0.25), inset 0 0 8px rgba(255,102,170,0.15)',
      }}
      aria-hidden
    />
  );
}
