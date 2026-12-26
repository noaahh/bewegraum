const {test, expect} = require('@playwright/test')
const fs = require('node:fs')
const path = require('node:path')
const {pathToFileURL} = require('node:url')
const {contentDir, loadCatalog, reachProblems} = require('../scripts/catalog.cjs')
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
    [{second: 5}, /unknown property/],
    [{motion: {poses: []}}, /motion.poses: expected/],
    [{motion: {poses: [{at: 0}, {at: 1}]}}, /poses\[1\].at/],
    [{motion: {poses: [{at: 0, hand: [0, 0, 0]}]}}, /poses\[0\].hand: unknown property/],
    [{motion: {poses: [{at: 0, leftArm: [90, 0]}]}}, /leftArm: expected three numbers/],
    [{motion: {poses: [{at: 0, arms: [90, 0, 0], leftHand: [0, 0, 0]}]}}, /choose hands or arms/],
    [{motion: {start: 'lying', poses: [{at: 0}]}}, /motion.start/],
    [{motion: {poses: [{at: 0}], props: [{type: 'ball', at: [0, 0, 0]}]}}, /props\[0\].type/]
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

test('every movement example in the docs works, and unreachable places are named', async ({page}, info) => {
  const {dir, add} = fixture(info)
  const docs = fs.readFileSync(path.resolve(__dirname, '../docs/exercises.md'), 'utf8')
  const examples = [...docs.matchAll(/```json\n("motion": \{[^]*?)```/g)].map(m => JSON.parse('{' + m[1] + '}').motion)
  expect(examples.length).toBe(3)
  const ids = examples.map((motion, n) => add('example-' + n, {motion}).id)
  for (const start of ['chair', 'floor', 'kneeling', 'back', 'side']) ids.push(add(start, {motion: {start, poses: [{at: 0}]}}).id)
  expect(reachProblems(loadCatalog(dir).exercises)).toEqual([])
  const far = {name: 'Weit', motion: {poses: [{at: 0, leftHand: [19, 260, 0]}]}}
  expect(reachProblems([far])).toEqual([expect.stringMatching(/^Weit: at 0 the left hand is \d+ cm out of reach$/)])
  const file = path.join(dir, 'index.html')
  fs.writeFileSync(file, build(dir))
  const errors = []
  page.on('pageerror', err => errors.push(err.message))
  await page.goto(pathToFileURL(file).href)
  await page.click('#library')
  for (const id of ids) await expect(page.locator('[data-move="' + id + '"] svg.pose circle')).toBeVisible()
  // The second and third example: a hold stays in its last pose, a repetition returns to its first.
  const travel = await page.evaluate(ids => ids.map(id => {
    const at = t => pose(moves[id].motion.rig, t).limbs[1].w
    return [at(0).distanceTo(at(.5)) > 20, at(0).distanceTo(at(1)) < .01]
  }), ids.slice(0, 3))
  expect(travel).toEqual([[true, true], [true, false], [true, true]])
  await page.click('[data-move="' + ids[0] + '"] .card')
  await expect(page.locator('.art canvas')).toBeVisible()
  expect(errors).toEqual([])
})

test('the sample movement from the command line is valid', ({}, info) => {
  const {dir} = fixture(info)
  addExercise(dir, 'sample', true)
  expect(reachProblems(loadCatalog(dir).exercises)).toEqual([])
})
