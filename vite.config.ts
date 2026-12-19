import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {outDir:'docs',target:'es2022',assetsInlineLimit:0,cssCodeSplit:false,emptyOutDir:true},
  server: {strictPort:true,host:'127.0.0.1'}
})
