import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FBF8F2',
        'warm-white': '#FFFFFF',
        champagne: '#F3ECDD',
        gold: { DEFAULT: '#B8934A', light: '#D4B26A', pale: '#E8D3A0', dark: '#977432' },
        espresso: '#1F1A14',
        muted: '#6B6256',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['Jost', 'system-ui', 'sans-serif'],
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #C9A55C 0%, #E8D3A0 50%, #B8934A 100%)',
      },
      boxShadow: {
        'warm-sm': '0 4px 20px -2px rgba(31, 26, 20, 0.05)',
        'warm-md': '0 12px 32px -6px rgba(31, 26, 20, 0.08)',
      },
      borderColor: { hairline: 'rgba(184, 147, 74, 0.35)' },
    },
  },
  plugins: [],
};

export default config;
