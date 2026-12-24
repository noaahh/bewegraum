const {test, expect} = require('@playwright/test')
const {pathToFileURL} = require('node:url')
const {exercises, routines} = require('../scripts/catalog.cjs').loadCatalog()
const desk = routines.findIndex(routine => routine.name === '5 Dehnungen am Schreibtisch')

// Records every line with its time relative to the start of the interval.
test.beforeEach(async ({page}) => {
  page.on('pageerror', err => { throw err })
  await page.addInitScript(() => {
    window.spoken = []
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text } }
    Object.defineProperty(window, 'speechSynthesis', {value: {
      speaking: false, cancel() {},
      speak(line) { spoken.push({text: line.text, pos, at: elapsed / 1000 - queue[pos]?.rest}) }
    }})
  })
  await page.goto(pathToFileURL(process.cwd() + '/index.html').href)
})

async function listen(page, count) {
  return page.evaluate(async count => {
    toggle()
    const frame = () => new Promise(requestAnimationFrame)
    while (run && pos < count) {
      const from = pos
      // Whole-second steps keep the order while the clock runs fast.
      while (pos === from && run) { elapsed += 1000; await new Promise(done => setTimeout(done, 45)); await frame() }
    }
    if (run) pause()
    return {spoken, queue: queue.map(({i, name, side, rest, sec, again, label}) => ({i, name, side, rest, sec, again, label}))}
  }, count)
}

test('the explanation comes before the clock, encouragement at the end', async ({page}) => {
  test.setTimeout(90000)
  await page.evaluate(n => { selectPrepared(n); startDraft(); pause(); go(0); spoken.length = 0 }, desk)
  const {spoken, queue} = await listen(page, 4)
  const lines = (pos, during) => spoken.filter(line => line.pos === pos && (line.at >= 0) === during).map(line => line.text)
  const pancake = exercises.find(m => m.id === 1000), figure = exercises.find(m => m.id === 1001)

  expect(lines(0, false)).toEqual([pancake.name + '.', ...pancake.voice.setup])
  expect(lines(0, true).slice(0, 3)).toEqual(['Los.', ...pancake.voice.hold])
  expect(lines(0, true).slice(-2)).toEqual(['Noch zehn Sekunden.', pancake.voice.push.at(-1)])

  // The other side swaps left and right and only repeats the short version.
  expect(lines(1, false)).toEqual(['Und lösen.', figure.name + ', links.', ...figure.voice.setup])
  expect(lines(2, false)).toEqual(['Und lösen.', 'Jetzt rechts.', 'Rechter Knöchel aufs Knie, Brust nach vorn.'])
  expect(lines(3, false)).toEqual(['Und lösen.', pancake.name + '.', pancake.voice.again])
  expect(lines(3, true)).toContain(pancake.voice.hold[0])
  expect(lines(3, true)).not.toContain(pancake.voice.hold[1])

  expect(queue.map(q => q.sec)).toEqual(Array(14).fill(30))
  expect(queue[0].rest).toBeGreaterThan(8)
  expect(queue[3].rest).toBe(8)
  expect(queue.map(q => q.label).slice(0, 5)).toEqual(['Runde 1/2', 'Links · Runde 1/2', 'Rechts · Runde 1/2', 'Runde 2/2', 'Links · Runde 2/2'])
})

test('explanations can be shortened and never delay a muted workout', async ({page}) => {
  const rests = () => page.evaluate(() => { reset(); return queue.slice(0, 3).map(q => q.rest) })
  await page.evaluate(n => { selectPrepared(n); startDraft(); pause() }, desk)
  const full = await page.evaluate(() => queue.reduce((sum, q) => sum + q.rest + q.sec, 0))
  await page.evaluate(n => { home(); selectPrepared(n) }, desk)
  await expect(page.locator('.overviewHero .metrics')).toContainText(Math.ceil(full / 60) + ' Min.')
  await page.click('#config')
  await page.getByLabel('Übungen vor dem Start erklären').uncheck()
  await page.keyboard.press('Escape')
  expect(await rests()).toEqual([5, 8, 8])
  await page.evaluate(() => { prefs.explain = true; prefs.voice = false })
  expect(await rests()).toEqual([5, 8, 8])
})

test('a very short interval gets no countdown that is already over', async ({page}) => {
  // Cat-cow has no single form cue, so nothing else fills the first seconds.
  await page.evaluate(() => { startDraft(false, true, {name: 'Kurz', ids: [10], amounts: [9]}); pause(); go(0); spoken.length = 0 })
  const {spoken} = await listen(page, 1)
  expect(spoken.map(line => line.text)).toContain('Los.')
  expect(spoken.map(line => line.text)).not.toContain('Noch zehn Sekunden.')
})

test('changing cues keep the side visible and the layout still', async ({page}) => {
  await page.setViewportSize({width: 390, height: 844})
  await page.evaluate(n => { selectPrepared(n); startDraft(); pause(); go(1) }, desk)
  const boxes = new Set()
  for (const second of [0, 6, 13, 21, 24]) {
    await page.evaluate(t => { run = true; elapsed = (queue[pos].rest + t) * 1000; paint(); run = false }, second)
    await expect(page.locator('#status')).toContainText('Links · Runde 1/2')
    boxes.add(JSON.stringify([await page.locator('.scene').boundingBox(), await page.locator('.time').boundingBox()]))
  }
  expect(boxes.size).toBe(1)
})

test('spoken lines fit their interval', () => {
  // The estimate of src/ui/voice.js, fitted to German system voices.
  const seconds = lines => {
    const text = lines.join(' ')
    return text.length / 16 + .8 * text.match(/[.!?]/g).length + .25 * (text.match(/[,:]/g)?.length || 0)
  }
  for (const {name, voice, perSide, seconds: length} of exercises.filter(m => m.voice)) {
    expect(seconds(voice.setup), name).toBeLessThan(16)
    expect(seconds(['Und lösen.', name + (perSide ? ', links.' : '.'), voice.again]), name).toBeLessThan(9)
    expect(1 + seconds(voice.hold) + voice.hold.length + seconds(voice.push.slice(0, 1)), name).toBeLessThan(length - 10)
    expect(seconds(voice.push.slice(-1)), name).toBeLessThan(4.3)
  }
})
