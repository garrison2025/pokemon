import {defineConfig} from 'astro/config';
export default defineConfig({output:'static',compressHTML:true,trailingSlash:'always',build:{format:'directory'}});
