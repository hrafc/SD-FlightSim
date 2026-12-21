import {copyFile,mkdir} from 'node:fs/promises';
await mkdir(new URL('./vendor/',import.meta.url),{recursive:true});
await copyFile(new URL('./node_modules/three/build/three.module.js',import.meta.url),new URL('./vendor/three.module.js',import.meta.url));
await copyFile(new URL('./node_modules/three/LICENSE',import.meta.url),new URL('./vendor/THREE-LICENSE.txt',import.meta.url));
console.log('Three.js r160 copied to vendor/. First-launch CDN no longer required.');
