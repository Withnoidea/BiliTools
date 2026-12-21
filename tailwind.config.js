/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fff1f5',
          100: '#ffe0e9',
          200: '#ffc4d6',
          300: '#ff9cb8',
          400: '#ff6694',
          500: '#fb7299',
          600: '#ec4e7e',
          700: '#c93a66',
          800: '#a63354',
          900: '#8c2e49',
        },
        ink: {
          900: '#1f2430',
          700: '#3d4453',
          500: '#6b7280',
          300: '#aeb4bf',
        },
      },
      boxShadow: {
        card: '0 1px 2px rgba(31,36,48,0.04), 0 8px 24px rgba(31,36,48,0.06)',
        'card-hover': '0 12px 32px rgba(251,114,153,0.18)',
      },
      fontFamily: {
        sans: [
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          '"Segoe UI"',
          '"PingFang SC"',
          '"Microsoft YaHei"',
          'sans-serif',
        ],
      },
    },
  },
  plugins: [],
}
