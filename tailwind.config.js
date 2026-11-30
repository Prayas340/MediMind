/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.{js,jsx,ts,tsx}', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#DAF1DE',
        sage: '#8EB69B',
        pine: '#235347',
      },
      fontFamily: {
        fraunces: ['Fraunces_600SemiBold'],
        'fraunces-bold': ['Fraunces_700Bold'],
        grotesk: ['SpaceGrotesk_400Regular'],
        'grotesk-medium': ['SpaceGrotesk_500Medium'],
        'grotesk-bold': ['SpaceGrotesk_700Bold'],
        garamond: ['AppleGaramond'],
        'garamond-italic': ['AppleGaramond_Italic'],
        'garamond-bold': ['AppleGaramond_Bold'],
        'garamond-light': ['AppleGaramond_Light'],
      },
    },
  },
  plugins: [],
};
