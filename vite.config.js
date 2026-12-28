import {defineConfig} from 'vite'

export default defineConfig({
  build:{
    rollupOptions:{
      output:{
        // Keep the local map independent of UI releases and the 3D engine.
        manualChunks(id){
          if(id.endsWith('/src/hangzhou.json'))return 'hangzhou'
          if(id.includes('/node_modules/three/'))return id.endsWith('/three.core.js')?'geometry':'webgl'
        }
      }
    }
  }
})
