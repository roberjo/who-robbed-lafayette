import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
// Builds to one self-contained index.html, so it can be hosted anywhere.
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { chunkSizeWarningLimit: 3000 } });
