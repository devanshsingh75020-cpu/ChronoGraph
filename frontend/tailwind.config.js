/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
    "./standalone.html"
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        cyber: {
          bg: '#0B0F17',
          surface: '#111827',
          card: '#161F30',
          border: '#1F2937',
          accent: '#06B6D4',
          cyan: '#06B6D4',
          emerald: '#10B981',
          purple: '#8B5CF6',
          amber: '#F59E0B',
          rose: '#F43F5E'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Consolas', 'Menlo', 'monospace']
      },
      boxShadow: {
        'neon-cyan': '0 0 20px -5px rgba(6, 182, 212, 0.4)',
        'neon-purple': '0 0 20px -5px rgba(139, 92, 246, 0.4)',
        'neon-emerald': '0 0 20px -5px rgba(16, 185, 129, 0.4)',
        'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { filter: 'drop-shadow(0 0 4px rgba(6, 182, 212, 0.6))' },
          '100%': { filter: 'drop-shadow(0 0 12px rgba(6, 182, 212, 0.9))' },
        }
      }
    },
  },
  plugins: [],
}
