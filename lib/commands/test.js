const path = require('path')
const run = require('bare-native-test')
const config = require('../config')
const transforms = require('../transforms')
const target = require('../target')
const generate = require('../entry')

module.exports = async function test(opts = {}) {
  const { base = process.cwd(), entry = 'test', platform, device } = opts

  const selected = await target({ platform, device, mode: 'test' })

  const project = await config(base, selected)

  const { ok } = await run(generate(base, path.resolve(base, entry), 'test'), {
    base,
    platform: selected.device.platform,
    device: selected.device.name,
    runtime: project.runtime,
    out: path.join(base, 'out', 'test'),
    build: {
      ...project.build,
      name: project.name,
      identifier: project.identifier,
      transforms: transforms(project)
    }
  })

  if (!ok) process.exitCode = 1
}
