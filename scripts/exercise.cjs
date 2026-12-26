const fs = require('node:fs')
const path = require('node:path')
const {contentDir, loadCatalog} = require('./catalog.cjs')

// A sample movement to edit: both arms rise overhead and come back down.
const movement = {
  start: 'standing',
  works: ['arms'],
  camera: {start: [40, 10]},
  poses: [{at: 0}, {at: 0.5, arms: [170, 10, 0]}]
}

function addExercise(dir, slug, animated = false) {
  if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Error('Choose a lowercase filename, e.g. bun run exercise morning-stretch')
  }
  const {exercises, groups} = loadCatalog(dir)
  const id = Math.max(999, exercises.at(-1).id) + 1
  if (id > 999999999) throw new Error('Choose a free numeric ID manually.')
  const exercise = {
    id,
    name: slug[0].toUpperCase() + slug.slice(1).replaceAll('-', ' '),
    group: groups[0],
    seconds: 30,
    libraryOnly: true,
    steps: ['Ausgangsposition beschreiben.', 'Bewegung beschreiben.'],
    ...animated ? {motion: movement} : {}
  }
  const file = 'exercises/' + slug + '.json'
  fs.writeFileSync(path.join(dir, file), JSON.stringify(exercise, null, 2) + '\n', {flag:'wx'})
  return file
}

module.exports = {addExercise}
if (require.main === module) {
  try {
    const file = addExercise(contentDir, process.argv.slice(2).find(arg => !arg.startsWith('--')), process.argv.includes('--movement'))
    console.log('Edit content/' + file + ', then run bun run build.')
  } catch (err) {
    console.error(err.code === 'EEXIST' ? 'This file already exists. Choose another name.' : err.message)
    process.exitCode = 1
  }
}
