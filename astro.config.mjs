import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// https://astro.build/config
export default defineConfig({
    site: 'https://qr.teklohai.com',
    vite: {
        plugins: [tailwindcss()]
    }
});
