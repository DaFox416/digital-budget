import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Generates the PNG icons from the SVG: `npm run pwa:icons`. Run it again if the SVG changes.
// Maskable (Android crops it to a circle or a squircle) and Apple icons get the icon's blue
// as padding, so no white corners show.
const iconBackground = '#0284c7'

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: iconBackground } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: iconBackground } },
  },
  images: ['public/favicon.svg'],
})
