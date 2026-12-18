// Bundle src/ and the validated content/ catalog into one standalone index.html.
const { readFileSync, writeFileSync } = require('node:fs')
const path = require('node:path')
const esbuild = require('esbuild')
const { loadCatalog, contentDir } = require('./catalog.cjs')

const root = path.resolve(__dirname, '..')
const read = file => readFileSync(path.join(root, file), 'utf8')

function bundle(options) {
  return esbuild.buildSync({
    absWorkingDir: root, bundle: true, write: false, charset: 'utf8', logLevel: 'silent', ...options
  }).outputFiles[0].text
}

function build(dir = contentDir) {
  const catalog = loadCatalog(dir)
  const script = bundle({
    entryPoints: ['src/main.js'], format: 'iife', minify: true, legalComments: 'none',
    define: { CATALOG: JSON.stringify(catalog) }
  })
  const mark = read('src/assets/mark.svg')
  const font = readFileSync(path.join(root, 'src/assets/font/dm-sans.woff2'), 'base64')
  const css = read('src/styles.css').replace('font/dm-sans.woff2', 'data:font/woff2;base64,' + font)
  const licenses = [read('LICENSE'), read('node_modules/three/LICENSE'), read('src/assets/font/LICENSE')]
  return read('src/index.html')
    .replace('href="mark.svg"', () => 'href="data:image/svg+xml;base64,' + Buffer.from(mark).toString('base64') + '"')
    .replace('<!--mark-->', () => mark)
    .replace('</style>', () => css + '</style>')
    .replace('<script></script>', () => '<script>\n/*\n' + licenses.join('\n') + '*/\n' + script.replaceAll('</script', '<\\/script') + '</script>')
}

module.exports = {build, bundle}
if (require.main === module) {
  try { writeFileSync(path.join(root, 'index.html'), build()) }
  catch (err) { console.error(err.message); process.exitCode = 1 }
}
