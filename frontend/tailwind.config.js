/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        'theme-bg': 'var(--theme-bg)',
        'theme-surface': 'var(--theme-surface)',
        'theme-border': 'var(--theme-border)',
        'theme-text': 'var(--theme-text)',
        'theme-subtext': 'var(--theme-subtext)',
        'theme-muted': 'var(--theme-muted)',
        'theme-accent': 'var(--theme-accent)',
        'theme-accent-fg': 'var(--theme-accent-fg)',
        // Legacy aliases used by study tools
        'idea-bg': 'var(--theme-bg)',
        'idea-surface': 'var(--theme-surface)',
        'idea-border': 'var(--theme-border)',
        'idea-text': 'var(--theme-text)',
        'idea-subtext': 'var(--theme-subtext)',
        'idea-muted': 'var(--theme-muted)',
        'idea-accent': 'var(--theme-accent)',
      },
      boxShadow: {
        'theme-glow': 'var(--theme-glow)',
        'theme-lg': 'var(--theme-shadow-lg)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui'],
      },
      transitionDuration: {
        theme: '300ms',
      },
    },
  },
  plugins: [],
};
