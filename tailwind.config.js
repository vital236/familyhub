 /** @type {import('tailwindcss').Config} */
 export default {
   content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
   darkMode: 'class',
   theme: {
     extend: {
       colors: {
         primary: {
           50: '#f0f4ff',
           100: '#dbe4ff',
           200: '#bac8ff',
           300: '#91a7ff',
           400: '#748ffc',
           500: '#5c7cfa',
           600: '#4c6ef5',
           700: '#4263eb',
           800: '#3b5bdb',
           900: '#364fc7',
         },
         accent: {
           50: '#fff0f6',
           100: '#ffdeeb',
           200: '#fcc2d7',
           300: '#faa2c1',
           400: '#f783ac',
           500: '#f06595',
           600: '#e64980',
           700: '#d6336c',
           800: '#c2255c',
           900: '#a61e4d',
         },
         surface: {
           light: '#f8f9fa',
           DEFAULT: '#ffffff',
           dark: '#1a1b2e',
           'dark-card': '#242540',
         },
       },
       fontFamily: {
         sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
       },
       borderRadius: {
         '2xl': '1rem',
         '3xl': '1.5rem',
       },
       boxShadow: {
         'soft': '0 2px 15px -3px rgba(0, 0, 0, 0.07), 0 10px 20px -2px rgba(0, 0, 0, 0.04)',
         'soft-lg': '0 10px 40px -10px rgba(0, 0, 0, 0.1)',
       },
     },
   },
   plugins: [],
 }
