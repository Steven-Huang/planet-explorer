import { build } from 'esbuild'
import fs from 'node:fs'
import http from 'node:http'
import { stops, habitats } from './src/data.js'

function voiceBank() {
  const names = [
    ...stops.flatMap(({ id }) => ['story-' + id, 'quiz-' + id, 'flip-' + id]),
    ...Object.keys(habitats).map((zone) => 'place-' + zone),
    ...Array.from({ length: 10 }, (_, i) => 'space-' + i),
  ]
  return names.map((name) => {
    const data = fs.readFileSync('assets/mandarin/' + name + '.mp3', 'base64')
    if (!data) throw new Error('Empty recording: ' + name)
    return '<script type="audio/mpeg" id="voice-' + name + '">' + data + '</script>'
  }).join('\n')
}
const pack = async () => {
  const js = (
    await build({
      entryPoints: ['src/main.js'],
      bundle: true,
      minify: true,
      write: false,
      loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
      legalComments: 'inline',
    })
  ).outputFiles[0].text
  const html = fs
    .readFileSync('src/index.html', 'utf8')
    .replace('/*styles*/', () => fs.readFileSync('src/style.css', 'utf8'))
    .replace('<!--voices-->', voiceBank)
    .replace('/*code*/', () => js.replaceAll('</script', '<\\/script'))
  const licenses = ['three', 'lucide', 'world-atlas'].map(
    (name) => name + '\n' + fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8'),
  )
  if (process.argv.includes('--camel'))
    fs.writeFileSync(
      '单峰驼预览.html',
      html.replace('<body class="space">', '<body class="space" data-camel>') +
        '\n<!-- ' +
        licenses.join('\n') +
        '-->',
    )
  fs.writeFileSync(
    'index.html',
    html + '\n<!-- Natural Earth coastlines via world-atlas.\n' + licenses.join('\n') + '\n-->',
  )
}
await pack()
if (process.argv.includes('--serve')) {
  for (const dir of ['src', 'assets']) fs.watch(dir, () => pack().catch(console.error))
  http
    .createServer((req, res) => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(fs.readFileSync('index.html'))
    })
    .listen(5173, '127.0.0.1')
}
