/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        vether: {
          bg: '#05070d',
          surface: '#0a1119',
          card: '#0e1622',
          border: '#1c2a3a',
          primary: '#0ecb81',
          'primary-light': '#35e0a1',
          'primary-dark': '#0aa66a',
          accent: '#f6465d',
          success: '#0ecb81',
          warning: '#f0b90b',
          danger: '#f6465d',
          text: '#e8eef5',
          'text-secondary': '#8b9bb0',
        }
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-green': 'linear-gradient(135deg, #0ecb81 0%, #35e0a1 100%)',
      },
      boxShadow: {
        'glow': '0 0 24px rgba(14, 203, 129, 0.28)',
        'glow-lg': '0 0 48px rgba(14, 203, 129, 0.35)',
        'glow-red': '0 0 24px rgba(246, 70, 93, 0.3)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-20px)' },
        }
      }
    },
  },
  plugins: [],
}
