// Validate content/ and load it for the build.
const fs = require('node:fs')
const path = require('node:path')
const contentDir = path.resolve(__dirname, '../content')

function check(ok, field, message) {
  if (!ok) throw new Error(field + ': ' + message)
}

function readJSON(dir, file) {
  const data = fs.readFileSync(path.join(dir, file), 'utf8')
  try { return JSON.parse(data) }
  catch (err) { throw new Error(file + ': ' + err.message) }
}

function fields(obj, field, allowed) {
  check(obj && typeof obj === 'object' && !Array.isArray(obj), field, 'expected an object')
  for (const key of Object.keys(obj)) {
    check(allowed.includes(key), field + '.' + key, 'unknown property')
  }
}

function text(value, field) {
  check(typeof value === 'string' && value.trim(), field, 'expected non-empty text')
}

function integer(value, field, min, max) {
  check(Number.isSafeInteger(value) && value >= min && value <= max, field,
    'expected an integer from ' + min + ' to ' + max)
}

function list(value, field, required = false) {
  check(Array.isArray(value) && (!required || value.length), field,
    required ? 'expected a non-empty list' : 'expected a list')
}

function strings(value, field, required = false) {
  list(value, field, required)
  value.forEach((str, i) => text(str, field + '[' + i + ']'))
}

function validateCue(cue, field) {
  if (cue === undefined) return
  if (!Array.isArray(cue)) return text(cue, field)
  list(cue, field, true)
  let previous = -1
  for (const [index, event] of cue.entries()) {
    const at = field + '[' + index + ']'
    fields(event, at, ['at', 'text'])
    text(event.text, at + '.text')
    check(Number.isFinite(event.at) && event.at < 1 && (index ? event.at > previous : event.at === 0),
      at + '.at', 'start at 0 and increase strictly up to, but excluding, 1')
    previous = event.at
  }
}

function imageURI(dir, filename, field) {
  text(filename, field)
  check(/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp)$/.test(filename), field,
    'use a local JPG, PNG or WebP filename in content/exercises/')
  const source = path.join(dir, 'exercises', filename)
  check(fs.existsSync(source) && fs.lstatSync(source).isFile(), field, 'missing image ' + filename)
  const bytes = fs.readFileSync(source)
  const format = path.extname(filename).slice(1).replace(/^jpg$/, 'jpeg')
  const valid = {
    jpeg: bytes.subarray(0,3).toString('hex') === 'ffd8ff',
    png: bytes.subarray(0,8).toString('hex') === '89504e470d0a1a0a',
    webp: bytes.toString('ascii',0,4) === 'RIFF' && bytes.toString('ascii',8,12) === 'WEBP'
  }
  check(valid[format], field, 'file header does not match ' + filename)
  return 'data:image/' + format + ';base64,' + bytes.toString('base64')
}

function validateMove(m, file, {groups, regions}, motions) {
  fields(m, file, ['id', 'name', 'group', 'seconds', 'reps', 'secondsPerRep', 'sets', 'perSide',
    'motion', 'image', 'steps', 'equipment', 'targets', 'cue', 'voice', 'phases', 'caution', 'breathing',
    'alternativeTo', 'libraryOnly'])
  integer(m.id, file + '.id', 0, 999999999)
  text(m.name, file + '.name')
  check(groups.includes(m.group), file + '.group', 'choose a group from catalog.json')
  strings(m.steps, file + '.steps', true)
  if ('seconds' in m) {
    check(!('reps' in m || 'secondsPerRep' in m), file, 'choose seconds or reps with secondsPerRep')
    integer(m.seconds, file + '.seconds', 5, 300)
  } else {
    integer(m.reps, file + '.reps', 1, 50)
    integer(m.secondsPerRep, file + '.secondsPerRep', 1, 300)
  }
  if ('sets' in m) integer(m.sets, file + '.sets', 1, 20)
  for (const key of ['perSide', 'libraryOnly']) {
    if (key in m) check(typeof m[key] === 'boolean', file + '.' + key, 'expected true or false')
  }
  if ('alternativeTo' in m) integer(m.alternativeTo, file + '.alternativeTo', 0, 999999999)
  if ('caution' in m) text(m.caution, file + '.caution')
  if ('equipment' in m) strings(m.equipment, file + '.equipment')
  if ('targets' in m) {
    strings(m.targets, file + '.targets')
    for (const name of m.targets) check(regions.includes(name), file + '.targets', 'unknown region ' + name)
  }
  if ('motion' in m) {
    text(m.motion, file + '.motion')
    check(Object.hasOwn(motions, m.motion), file + '.motion', 'no such preset in motions.json')
    check(!('image' in m), file, 'choose motion or image')
  }
  if ('breathing' in m) check(['synced', 'steady'].includes(m.breathing), file + '.breathing', 'expected synced or steady')
  validateCue(m.cue, file + '.cue')
  if ('voice' in m) {
    fields(m.voice, file + '.voice', ['setup', 'again', 'hold', 'push'])
    for (const key of ['setup', 'hold', 'push']) strings(m.voice[key], file + '.voice.' + key, true)
    text(m.voice.again, file + '.voice.again')
  }
  if ('phases' in m) {
    list(m.phases, file + '.phases', true)
    m.phases.forEach((phase, i) => {
      const at = file + '.phases[' + i + ']'
      fields(phase, at, ['name', 'steps', 'cue'])
      text(phase.name, at + '.name')
      if ('steps' in phase) strings(phase.steps, at + '.steps', true)
      validateCue(phase.cue, at + '.cue')
    })
  }
}

function loadCatalog(dir = contentDir) {
  const catalog = readJSON(dir, 'catalog.json')
  fields(catalog, 'catalog.json', ['groups', 'regions', 'routines'])
  for (const key of ['groups','regions']) {
    strings(catalog[key], 'catalog.json.' + key, true)
    check(new Set(catalog[key]).size === catalog[key].length, 'catalog.json.' + key, 'duplicate name')
  }
  const motions = readJSON(dir, 'motions.json')
  const angles = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
  const svgPath = value => typeof value === 'string' && /^[MmZzLlHhVvCcSsQqTtAa0-9., +\-]+$/.test(value)
  const rigs = new Set()
  for (const [name, preset] of Object.entries(motions)) {
    const key = 'motions.json.' + name
    fields(preset, key, ['rig', 'camera', 'pictogram'])
    integer(preset.rig, key + '.rig', 0, 999)
    check(!rigs.has(preset.rig), key + '.rig', 'another preset already uses rig ' + preset.rig)
    rigs.add(preset.rig)
    fields(preset.camera, key + '.camera', ['start', 'detail'])
    check(angles(preset.camera.start) && angles(preset.camera.detail), key + '.camera', 'expected [azimuth, elevation] in degrees')
    const p = preset.pictogram
    fields(p, key + '.pictogram', ['head', 'body', 'front', 'back', 'support'])
    check(angles(p.head) && ['body', 'front', 'back'].every(k => svgPath(p[k])) && (p.support === undefined || svgPath(p.support)),
      key + '.pictogram', 'expected head [x, y] and SVG paths body, front, back and optional support')
  }
  check([...rigs].every(rig => rig < rigs.size), 'motions.json', 'number rigs 0 to ' + (rigs.size - 1) + ' without gaps')
  const byID = new Map()
  const names = new Map()
  for (const file of fs.readdirSync(path.join(dir, 'exercises')).sort()) {
    if (!file.endsWith('.json')) continue
    const key = 'exercises/' + file
    const m = readJSON(dir, key)
    validateMove(m, key, catalog, motions)
    check(!byID.has(m.id), key + '.id', 'duplicate ID ' + m.id + ' in ' + names.get(m.id))
    if ('image' in m) m.image = imageURI(dir, m.image, key + '.image')
    byID.set(m.id, m)
    names.set(m.id, key)
  }
  check(byID.size, 'exercises/', 'no exercise definitions')
  const exercises = [...byID.values()].sort((a,b) => a.id - b.id)
  const paired = new Set()
  for (const m of exercises) {
    if (m.alternativeTo === undefined) continue
    const field = names.get(m.id) + '.alternativeTo'
    const base = byID.get(m.alternativeTo)
    check(base && base.alternativeTo === undefined && !paired.has(base.id), field, 'choose an unpaired base exercise')
    check(!!m.perSide === !!base.perSide && (m.sets ?? 1) === (base.sets ?? 1) &&
      (m.phases?.length ?? 1) === (base.phases?.length ?? 1), field, 'sides, sets and phase count must match')
    paired.add(base.id)
  }
  list(catalog.routines, 'catalog.json.routines', true)
  for (const [i, routine] of catalog.routines.entries()) {
    const field = 'catalog.json.routines[' + i + ']'
    fields(routine, field, ['name', 'description', 'ids'])
    text(routine.name, field + '.name')
    if ('description' in routine) text(routine.description, field + '.description')
    if (routine.ids === 'all') continue
    list(routine.ids, field + '.ids', true)
    for (const id of routine.ids) check(byID.has(id), field + '.ids', 'unknown exercise ID ' + id)
  }
  return {...catalog, exercises, motions}
}

module.exports = {loadCatalog, contentDir}
if (require.main === module) {
  try {
    const data = loadCatalog()
    console.log('Validated ' + data.exercises.length + ' exercises and ' + data.routines.length + ' routines.')
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  }
}
