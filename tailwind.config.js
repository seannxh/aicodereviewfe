const token = (name) => `rgb(var(--${name}) / <alpha-value>)`

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Nunito', 'system-ui', 'sans-serif'],
        display: ['"Baloo 2"', 'Nunito', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
      },
      colors: {
        bg: token('bg'),
        surface: token('surface'),
        subtle: token('subtle'),
        line: token('line'),
        edge: token('edge'),
        fg: token('fg'),
        muted: token('muted'),
        brand: token('brand'),
        'on-brand': token('on-brand'),
        bar: token('bar'),
        'on-bar': token('on-bar'),
        sun: token('sun'),
        code: token('code'),
        'code-fg': token('code-fg'),
        'mark-error': token('mark-error'),
        'mark-warning': token('mark-warning'),
        'mark-suggestion': token('mark-suggestion'),
        danger: token('danger'),
        warn: token('warn'),
        info: token('info'),
        ok: token('ok'),
      },
    },
  },
  plugins: [],
}
