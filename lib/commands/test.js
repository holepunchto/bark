const path = require('path')
const run = require('bare-native-test')
const config = require('../config')
const assets = require('../assets')
const transforms = require('../transforms')
const target = require('../target')
const compile = require('../compile')
const cache = require('../cache')

module.exports = async function* test(opts = {}) {
  const { base = process.cwd(), entry = 'test', platform, device, args = [] } = opts

  const selected = await target({ platform, device, mode: 'test' })

  const project = await config(base, selected)

  assets.write(project.assets)

  const { readModule, aliases } = compile('test', project.constants)

  const { ok, planned, count, failed } = await run(path.resolve(base, entry), {
    base,
    platform: selected.device.platform,
    device: selected.device,
    runtime: project.runtime,
    out: cache(base, 'test'),
    args,
    build: {
      ...project.build,
      name: project.name,
      identifier: project.identifier,
      transforms: transforms(project),
      readModule,
      aliases
    }
  })

  yield { type: 'result', ok, planned, count, failed }
}
