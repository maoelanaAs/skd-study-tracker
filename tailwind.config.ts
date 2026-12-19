import type { Config } from 'tailwindcss';

const color = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background: color('background'),
        foreground: color('foreground'),
        card: color('card'),
        elevated: color('elevated'),
        muted: color('muted'),
        'muted-foreground': color('muted-foreground'),
        border: color('border'),
        primary: color('primary'),
        'primary-foreground': color('primary-foreground'),
        destructive: color('destructive'),
        warning: color('warning'),
        info: color('info'),
        success: color('success'),
        twk: color('twk'),
        tiu: color('tiu'),
        tkp: color('tkp'),
      },
      borderRadius: { xl: '14px', lg: '10px', md: '8px' },
      fontFamily: {
        sans: ['"Inter"', 'ui-sans-serif', 'system-ui', '-apple-system', '"Segoe UI"', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
} satisfies Config;
