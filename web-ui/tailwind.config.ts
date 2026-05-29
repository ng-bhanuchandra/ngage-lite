import type { Config } from "tailwindcss"

const config = {
  // ... other config
  theme: {
    extend: {
      animation: {
        'spin-slow': 'spin 8s linear infinite',
        'gradient-flow': 'gradient 4s linear infinite',
        'pulse-ring': 'pulse-ring 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        gradient: {
          '0%, 100%': {
            'background-size': '200% 200%',
            'background-position': 'left center'
          },
          '50%': {
            'background-size': '200% 200%',
            'background-position': 'right center'
          },
        },
        'pulse-ring': {
          '0%': { transform: 'scale(0.95)', opacity: '0.5' },
          '50%': { transform: 'scale(1)', opacity: '0.8' },
          '100%': { transform: 'scale(0.95)', opacity: '0.5' },
        },
        'move-diagonal': {
          '0%': { transform: 'translate(0, 0)' },
          '100%': { transform: 'translate(-100%, -100%)' },
        },
        'move-horizontal': {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-100%)' },
        },
        'move-vertical': {
          '0%': { transform: 'translateY(0)' },
          '100%': { transform: 'translateY(-100%)' },
        },
      },
      transitionDelay: {
        '300': '300ms',
        '600': '600ms',
      },
      // ... other extensions
    },
  },
  // ... rest of config
} satisfies Config

export default config 