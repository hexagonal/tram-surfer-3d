import { readFileSync } from 'node:fs'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default {
  base: './',
  plugins: [
    viteSingleFile(),
    {
      name: 'bundle-licences',
      transformIndexHtml(html) {
        const notices = [
          'Tram Surfer 2\nCopyright (c) 2026 hexagonal\n',
          readFileSync('LICENSE', 'utf8'),
          readFileSync('node_modules/three/LICENSE', 'utf8'),
          readFileSync('node_modules/@fontsource/barlow/LICENSE', 'utf8')
        ].join('\n')
        return html.replace('</body>', '<script type="text/plain" id="licences">' + notices + '</script></body>')
      }
    }
  ]
}
