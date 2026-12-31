import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwind from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://familyos.formen.cc',
  integrations: [react()],
  vite: { plugins: [tailwind()] },
});
