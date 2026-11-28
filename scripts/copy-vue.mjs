import { copyFile, mkdir } from 'node:fs/promises';

const destination = new URL('../assets/js/vendor/', import.meta.url);
await mkdir(destination, { recursive: true });
await Promise.all([
    copyFile(new URL('../node_modules/vue/dist/vue.runtime.esm-browser.prod.js', import.meta.url),
        new URL('vue.mjs', destination)),
    copyFile(new URL('../node_modules/vue/LICENSE', import.meta.url), new URL('vue-LICENSE.txt', destination)),
]);
