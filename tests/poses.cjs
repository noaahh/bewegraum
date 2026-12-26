const {bundle} = require('../scripts/build.cjs')
const {loadCatalog} = require('../scripts/catalog.cjs')
const source = bundle({
  stdin: {contents: "export {holds, pose} from './src/scene/rig.js'\nexport {moveList} from './src/data.js'", resolveDir: process.cwd()},
  format: 'cjs', platform: 'node', external: ['three'], define: {CATALOG: JSON.stringify(loadCatalog())}
})
const module_ = {exports: {}}
new Function('module', 'exports', 'require', source)(module_, module_.exports, require)
const {holds, pose, moveList} = module_.exports
const frames = []
for (const {name, motion, phases} of moveList) {
  if (!motion) continue
  const i = motion.rig
  for (let phase = 0; phase < (phases.length || 1); phase++) {
    for (let n = 0; n <= 40; n++) frames.push({i, name, phase, n, ...pose(i, n / 40, phase)})
    // Held stretches keep sinking after the first cycle.
    if (holds(i)) for (let n = 41; n <= 90; n++) frames.push({i, name, phase, n, ...pose(i, 1 + (n - 40) / 8, phase)})
  }
}
console.log(JSON.stringify(frames, (k, v) => v?.isVector3 ? v.toArray() : v))
