const path = require('path')
const build = require('bare-build')
const config = require('../config')
const transforms = require('../transforms')
const target = require('../target')
const generate = require('../entry')
const onexit = require('../exit')
const { status, lines } = require('../output')

module.exports = async function run(opts = {}) {
  const { base = process.cwd(), platform, device } = opts

  const selected = await target({ platform, device, mode: 'run' })

  const project = await config(base, selected)

  const out = path.join(base, 'out', selected.device.host)

  status(`Building into ${out}`)

  let built = null

  for await (const resource of build(generate(base, project.entry), {
    ...project.build,
    base,
    name: project.name,
    identifier: project.identifier,
    hosts: [selected.device.host],
    out,
    runtime: project.runtime,
    transforms: transforms(project),
    // Only an app can be installed and launched.
    package: false,
    standalone: false
  })) {
    if (resource.type === 'app') built = resource.path
  }

  let app = null
  let stopping = false

  onexit(async () => {
    stopping = true

    if (app !== null) await app.close()
  })

  await selected.device.install(built)

  app = await selected.device.launch(built, { activate: true })

  status(`Launched on ${selected.device.name}`)

  if (app.stdout) lines(app.stdout, (line) => console.log(line))
  if (app.stderr) lines(app.stderr, (line) => console.error(line))

  const { code, signal } = await app.exited

  // Closing the app ends the process that ran it, whose exit says nothing
  // about the app.
  if (stopping) return

  // Not every platform reports how an app exits.
  if (code !== null) status(`App exited with code ${code}`)
  else if (signal !== null) status(`App stopped by ${signal}`)
  else status('App closed')

  if (code) process.exitCode = code
}
