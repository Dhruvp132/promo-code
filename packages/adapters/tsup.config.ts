import { defineConfig } from 'tsup'

export default defineConfig([
  {
    entry: { index: 'src/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
  },
  {
    entry: { 'payload/index': 'src/payload/index.ts' },
    format: ['esm', 'cjs'],
    dts: true,
  },
])
