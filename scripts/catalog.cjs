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

const triple = value => Array.isArray(value) && value.length === 3 && value.every(Number.isFinite)
const angles = value => Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
const starts = ['standing', 'chair', 'floor', 'kneeling', 'all-fours', 'back', 'side']
const limbs = {hands: 'Hand', arms: 'Arm', feet: 'Foot', legs: 'Leg', toes: 'Toes', knees: 'Knee', elbows: 'Elbow'}
const triples = ['hips', ...Object.entries(limbs).flatMap(([both, one]) => [both, 'left' + one, 'right' + one])]
const turns = ['lean', 'sideways', 'roll', 'twist', 'nod']
const located = ['wall', 'chair', 'table', 'step', 'cushion', 'towel']

function validateCamera(camera, field) {
  fields(camera, field, ['start', 'detail', 'focus'])
  for (const key of ['start', 'detail']) {
    if (key in camera) check(angles(camera[key]), field + '.' + key, 'expected [azimuth, elevation] in degrees')
  }
  if ('focus' in camera) check(camera.focus === 'legs', field + '.focus', 'expected legs')
}

function validatePictogram(p, field) {
  const svgPath = value => typeof value === 'string' && /^[MmZzLlHhVvCcSsQqTtAa0-9., +\-]+$/.test(value)
  fields(p, field, ['head', 'body', 'front', 'back', 'support'])
  check(angles(p.head) && ['body', 'front', 'back'].every(k => svgPath(p[k])) && (p.support === undefined || svgPath(p.support)),
    field, 'expected head [x, y] and SVG paths body, front, back and optional support')
}

// A movement described in the exercise file. src/scene/poses.js brings it to life.
function validateMovement(motion, field) {
  fields(motion, field, ['start', 'poses', 'hold', 'works', 'props', 'camera', 'pictogram'])
  if ('start' in motion) check(starts.includes(motion.start), field + '.start', 'expected one of ' + starts.join(', '))
  if ('hold' in motion) check(typeof motion.hold === 'boolean', field + '.hold', 'expected true or false')
  list(motion.poses, field + '.poses', true)
  let previous = -1
  for (const [i, pose] of motion.poses.entries()) {
    const at = field + '.poses[' + i + ']'
    fields(pose, at, ['at', ...turns, ...triples])
    check(Number.isFinite(pose.at) && pose.at <= 1 && (motion.hold || pose.at < 1) && (i ? pose.at > previous : pose.at === 0),
      at + '.at', 'start at 0 and increase strictly up to ' + (motion.hold ? '1' : 'but excluding 1'))
    previous = pose.at
    for (const key of turns) if (key in pose) check(Number.isFinite(pose[key]), at + '.' + key, 'expected degrees')
    for (const key of triples) if (key in pose) check(triple(pose[key]), at + '.' + key, 'expected three numbers')
    for (const side of ['left', 'right']) for (const [a, b, both, other] of [['Hand', 'Arm', 'hands', 'arms'], ['Foot', 'Leg', 'feet', 'legs']]) {
      check(!((side + a in pose || both in pose) && (side + b in pose || other in pose)), at, 'choose ' + both + ' or ' + other + ', not both')
    }
  }
  if ('works' in motion) {
    strings(motion.works, field + '.works')
    const known = ['arms', 'legs', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']
    for (const name of motion.works) check(known.includes(name), field + '.works', 'expected ' + known.join(', '))
  }
  if ('props' in motion) {
    list(motion.props, field + '.props')
    for (const [i, prop] of motion.props.entries()) {
      const at = field + '.props[' + i + ']', placed = located.includes(prop?.type)
      check(placed || ['stick', 'band'].includes(prop?.type), at + '.type', 'expected ' + [...located, 'stick', 'band'].join(', '))
      fields(prop, at, placed ? ['type', 'at', ...prop.type === 'wall' ? ['side'] : prop.type === 'chair' ? ['back'] : []] : ['type'])
      if (placed) check(triple(prop.at), at + '.at', 'expected [x, y, z]')
    }
  }
  if ('camera' in motion) validateCamera(motion.camera, field + '.camera')
  if ('pictogram' in motion) validatePictogram(motion.pictogram, field + '.pictogram')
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
    if (m.motion && typeof m.motion === 'object') validateMovement(m.motion, file + '.motion')
    else {
      text(m.motion, file + '.motion')
      check(Object.hasOwn(motions, m.motion), file + '.motion', 'no such preset in motions.json')
    }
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
  const rigs = new Set()
  for (const [name, preset] of Object.entries(motions)) {
    const key = 'motions.json.' + name
    fields(preset, key, ['rig', 'camera', 'pictogram'])
    integer(preset.rig, key + '.rig', 0, 999)
    check(!rigs.has(preset.rig), key + '.rig', 'another preset already uses rig ' + preset.rig)
    rigs.add(preset.rig)
    validateCamera(preset.camera, key + '.camera')
    check(preset.camera.start && preset.camera.detail, key + '.camera', 'expected start and detail')
    if ('pictogram' in preset) validatePictogram(preset.pictogram, key + '.pictogram')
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

// Name every hand and foot that a described movement places further away than the limb reaches.
function reachProblems(exercises) {
  const {bundle} = require('./build.cjs')
  const module_ = {exports: {}}
  new Function('module', 'exports', 'require', bundle({
    entryPoints: ['src/scene/poses.js'], format: 'cjs', platform: 'node', external: ['three']
  }))(module_, module_.exports, require)
  return exercises.filter(m => m.motion?.poses).flatMap(m => {
    const pose = module_.exports.describe(m.motion)
    return m.motion.poses.flatMap(({at}) => pose(at).limbs.flatMap((limb, n) => limb.miss > .5
      ? [m.name + ': at ' + at + ' the ' + ['left', 'right'][n] + ' ' + limb.missing + ' is ' + Math.ceil(limb.miss) + ' cm out of reach'] : []))
  })
}

module.exports = {loadCatalog, reachProblems, contentDir}
if (require.main === module) {
  try {
    const data = loadCatalog(), problems = reachProblems(data.exercises)
    if (problems.length) throw new Error(problems.join('\n'))
    console.log('Validated ' + data.exercises.length + ' exercises and ' + data.routines.length + ' routines.')
  } catch (err) {
    console.error(err.message)
    process.exitCode = 1
  }
}
