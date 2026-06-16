/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'vibe-bg': 'var(--vibe-bg)',
        'vibe-surface': 'var(--vibe-surface)',
        'vibe-glass': 'var(--vibe-glass)',
        'vibe-border': 'var(--vibe-border)',
        'vibe-border-solid': 'var(--vibe-border-solid)',
        'vibe-text': 'var(--vibe-text)',
        'vibe-accent': 'var(--vibe-accent)',
        'vibe-glow': 'var(--vibe-glow)',
        'vibe-neon-green': 'var(--vibe-neon-green)',
        'vibe-neon-cyan': 'var(--vibe-neon-cyan)',
        'vibe-neon-pink': 'var(--vibe-neon-pink)',
        'vibe-timeline': 'var(--vibe-timeline-line)',
      },
      boxShadow: {
        'vibe-glow': '0 0 15px rgba(255, 102, 170, 0.5), inset 0 0 10px rgba(255, 102, 170, 0.2)',
        'vibe-glow-cyan': '0 0 14px rgba(0, 255, 255, 0.45)',
        'vibe-glow-pink': '0 0 15px rgba(255, 102, 170, 0.5), inset 0 0 10px rgba(255, 102, 170, 0.2)',
        'vibe-capsule': '0 0 15px rgba(255, 102, 170, 0.5), inset 0 0 10px rgba(255, 102, 170, 0.2)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      scale: {
        102: '1.02',
      },
      transitionDuration: {
        vibe: '300ms',
      },
      keyframes: {
        'neon-glow-loop': {
          '0%, 100%': {
            boxShadow:
              '0 0 12px rgba(255, 102, 170, 0.4), inset 0 0 8px rgba(255, 102, 170, 0.15)',
          },
          '50%': {
            boxShadow:
              '0 0 22px rgba(255, 102, 170, 0.65), inset 0 0 14px rgba(255, 102, 170, 0.32)',
          },
        },
        'neon-breathe': {
          '0%, 100%': {
            textShadow: '0 0 8px rgba(255, 102, 170, 0.35)',
          },
          '50%': {
            textShadow:
              '0 0 16px rgba(255, 102, 170, 0.75), 0 0 28px rgba(255, 102, 170, 0.35)',
          },
        },
      },
      animation: {
        'neon-glow-loop': 'neon-glow-loop 2.4s ease-in-out infinite',
        'neon-breathe': 'neon-breathe 2.8s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
