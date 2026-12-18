const {bundle} = require('../scripts/build.cjs')
const {loadCatalog} = require('../scripts/catalog.cjs')
const source = bundle({
  stdin: {contents: "export {pose} from './src/scene/rig.js'\nexport {moveList} from './src/data.js'", resolveDir: process.cwd()},
  format: 'cjs', platform: 'node', external: ['three'], define: {CATALOG: JSON.stringify(loadCatalog())}
})
const module_ = {exports: {}}
new Function('module', 'exports', 'require', source)(module_, module_.exports, require)
const {pose, moveList} = module_.exports
const frames = []
for (const {name, motion, phases} of moveList) {
  if (!motion) continue
  const i = motion.rig
  for (let phase = 0; phase < (phases.length || 1); phase++) {
    for (let n = 0; n <= 40; n++) frames.push({i, name, phase, n, ...pose(i, n / 40, phase)})
  }
}
console.log(JSON.stringify(frames, (k, v) => v?.isVector3 ? v.toArray() : v))
