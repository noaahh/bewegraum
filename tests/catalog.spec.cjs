const {test, expect} = require('@playwright/test')
const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {contentDir, loadCatalog} = require('../scripts/catalog.cjs')
const {addExercise} = require('../scripts/exercise.cjs')
const {build} = require('../scripts/build.cjs')

function fixture(info) {
  const dir = info.outputPath('host')
  fs.mkdirSync(dir, {recursive: true})
  for (const name of ['catalog.json', 'motions.json', 'exercises']) {
    fs.cpSync(path.join(contentDir, name), path.join(dir, name), {recursive: true})
  }
  function add(slug, options = {}) {
    const file = path.join(dir, addExercise(dir, slug))
    const defaults = JSON.parse(fs.readFileSync(file, 'utf8'))
    const exercise = {...defaults, ...options}
    fs.writeFileSync(file, JSON.stringify(exercise))
    return exercise
  }
  return {dir, add}
}

test('a new exercise has a stable ID, a safe path and a valid default plan', ({}, info) => {
  const {dir, add} = fixture(info)
  const first = add('test-stretch')
  const second = add('another-stretch')
  expect(second.id).toBeGreaterThan(first.id)
  expect(loadCatalog(dir).exercises.at(-2)).toEqual(first)
  expect(() => add('test-stretch')).toThrow(/EEXIST/)
  expect(() => add('../test')).toThrow(/filename/)
  expect(loadCatalog(dir).exercises.at(-2)).toEqual(first)
})

test('invalid definitions fail before publishing and identify the offending field', ({}, info) => {
  const {dir, add} = fixture(info)
  const valid = add('test-stretch')
  for (const [changes, error] of [
    [{id: 0}, /duplicate ID/],
    [{motion: 'unknown'}, /motion: no such preset/],
    [{image: '../image.jpg'}, /image: use a local/],
    [{seconds: 0}, /seconds: expected/],
    [{reps: 5}, /choose seconds or reps/],
    [{cue: [{at: .3, text: 'Start'}]}, /cue\[0\].at/],
    [{phases: [{}]}, /phases\[0\].name/],
    [{alternativeTo: 0, perSide: true}, /sides, sets/],
    [{steps: []}, /steps: expected/],
    [{second: 5}, /unknown property/]
  ]) {
    fs.writeFileSync(path.join(dir, 'exercises/test-stretch.json'), JSON.stringify({...valid, ...changes}))
    expect(() => build(dir)).toThrow(error)
  }
})

test('a self-hosted page can teach and play written, photo and preset exercises offline', async ({page}, info) => {
  const {dir, add} = fixture(info)
  const written = add('test-text', {
    name: 'Test <b> & "</script>"', steps: ['Lies <em>das</em>.'], cue: 'Locker lassen'
  })
  const motion = add('test-motion', {
    name: 'Test mit Bewegung', motion: 'deep-squat', perSide: true, sets: 2,
    seconds: undefined, reps: 3, secondsPerRep: 2, phases: [{name: 'A'}, {name: 'B'}]
  })
  fs.writeFileSync(path.join(dir, 'exercises/example.png'), await page.screenshot({clip: {x:0,y:0,width:16,height:16}}))
  const photo = add('test-photo', {image: 'example.png'})
  const file = path.join(dir, 'index.html')
  fs.writeFileSync(file, build(dir))
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.context().setOffline(true)
  await page.goto(pathToFileURL(file).href)
  await page.click('#library')
  await page.click('[data-move="' + photo.id + '"] .card')
  await expect(page.locator('.exercisePhoto')).toBeVisible()
  expect(await page.locator('.exercisePhoto').evaluate(img => img.naturalWidth)).toBe(16)
  await expect(page.locator('summary')).toHaveCount(0)
  await page.click('#library')
  await page.click('[data-move="' + motion.id + '"] .card')
  await expect(page.locator('.art canvas')).toBeVisible()
  await page.getByRole('button', {name: 'Ausprobieren'}).click()
  expect(await page.evaluate(() => [queue.length, queue[0].sec, queue.at(-1).set])).toEqual([8, 6, 2])
  await page.evaluate(() => { go(7); checkpoint() })
  await page.reload()
  expect(await page.evaluate(() => [queue[pos].i, queue[pos].set, queue[pos].phase])).toEqual([motion.id, 2, 1])
  await page.click('#library')
  await page.click('[data-move="' + written.id + '"] .card')
  await expect(page.locator('h1')).toHaveText(written.name)
  await expect(page.locator('.learningText li')).toHaveText(written.steps[0])
  await page.getByRole('button', {name: 'Ausprobieren'}).click()
  await page.getByRole('button', {name: 'Neue Session starten'}).click()
  await expect(page.locator('.scene li')).toBeVisible()
  await expect(page.locator('.scene li')).toHaveText(written.steps[0])
  await expect(page.locator('.scene canvas, .scene summary')).toHaveCount(0)
  expect(errors).toEqual([])
})
