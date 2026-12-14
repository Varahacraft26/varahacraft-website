import {build} from 'esbuild';
await build({entryPoints:['editor.mjs'],bundle:true,outfile:'public/admin.js',format:'iife',platform:'browser',target:'es2022',minify:true});
