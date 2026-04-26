export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eff6ff',
          100: '#dbeafe',
          200: '#bfdbfe',
          300: '#93c5fd',
          400: '#60a5fa',
          500: '#3b82f6',
          600: '#2563eb',
          700: '#1d4ed8',
          800: '#1e40af',
          900: '#1e3a8a'
        }
      },
      boxShadow: {
        card: '0 8px 24px rgba(15, 23, 42, 0.08)',
        'card-hover': '0 14px 34px rgba(15, 23, 42, 0.12)'
      },
      fontFamily: {
        display: ['Georgia', 'serif']
      }
    }
  },
  plugins: []
}
