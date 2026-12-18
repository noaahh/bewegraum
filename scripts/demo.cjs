// Record docs/demo.gif from the built index.html. Needs ffmpeg on PATH.
const {chromium} = require('@playwright/test')
const {execFileSync} = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const {pathToFileURL} = require('node:url')

const root = path.resolve(__dirname, '..')
const output = path.join(root, 'docs/demo.gif')
const size = {width: 1200, height: 760}

async function record(dir) {
  const browser = await chromium.launch({executablePath: process.env.CHROMIUM_PATH, args: ['--enable-unsafe-swiftshader']})
  const context = await browser.newContext({viewport: size, recordVideo: {dir, size}})
  const page = await context.newPage()
  const wait = ms => page.waitForTimeout(ms)
  await page.goto(pathToFileURL(path.join(root, 'index.html')).href)
  await wait(1800)

  // Library: hover previews
  await page.click('#library')
  await wait(900)
  const tiles = page.locator('.tile .card')
  for (const n of [0, 1, 2]) {
    await tiles.nth(n).hover()
    await wait(1300)
  }

  // Learning screen: drag to rotate the figure
  await tiles.nth(0).click()
  await wait(1200)
  const box = await page.locator('.art').first().boundingBox()
  const x = box.x + box.width / 2, y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 20; i++) {
    await page.mouse.move(x - i * 9, y)
    await wait(60)
  }
  await page.mouse.up()
  await wait(1200)

  // Training from Heute
  await page.click('#program')
  await wait(900)
  await page.getByRole('button', {name: 'Training starten'}).first().click()
  await wait(6500)

  const video = page.video()
  await context.close()
  await browser.close()
  return video.path()
}

async function main() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bewegraum-demo-'))
  try {
    const video = await record(dir)
    // Skip the blank first frames, play at 1.6x and keep the GIF small with a shared palette.
    const filter = 'setpts=PTS/1.6,fps=15,scale=800:-1:flags=lanczos,split[a][b];' +
      '[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle'
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.6', '-i', video, '-vf', filter, '-loop', '0', output], {stdio: 'inherit'})
    console.log('Wrote ' + path.relative(root, output) + ' (' + Math.round(fs.statSync(output).size / 1024) + ' KB)')
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
}

main().catch(err => { console.error(err.message); process.exitCode = 1 })
