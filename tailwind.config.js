/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Neutral slate base. The key stays "warm" so existing classes keep working.
        warm: {
          50: '#f8fafc', 100: '#f4f6f8', 200: '#e5e9ef', 300: '#cfd6e0', 400: '#94a3b8', 500: '#64748b',
          600: '#475569', 700: '#334155', 800: '#1f2a3c', 900: '#131c2e', 950: '#0b1220',
        },
        // Deep business blue.
        accent: {
          DEFAULT: '#1d4ed8', strong: '#1e40af',
          50: '#eff6ff', 100: '#dbeafe', 200: '#bfdbfe', 300: '#93c5fd', 400: '#60a5fa', 500: '#3b82f6',
          600: '#1d4ed8', 700: '#1e40af', 800: '#1e3a8a', 900: '#172554', 950: '#0f1a3d',
        },
      },
    },
  },
  plugins: [],
};
