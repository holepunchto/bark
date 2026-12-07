const fs = require('fs')
const path = require('path')
const build = require('bare-build')
const config = require('../config')
const transforms = require('../transforms')
const target = require('../target')
const compile = require('../compile')
const cache = require('../cache')
const onexit = require('../exit')
const { status, location } = require('../output')

module.exports = async function run(opts = {}) {
  const { base = process.cwd(), platform, device, clean = false } = opts

  const selected = await target({ platform, device, mode: 'run' })

  const project = await config(base, selected)

  const out = cache(base, 'run')

  // The app a run built is run again as it is, unless it is cleaned.
  let built = clean === false ? kept(out, selected.device.host) : null

  if (built !== null) {
    status(`Running ${location(built)}`)
  } else {
    status(`Building into ${location(out)}`)

    const { readModule, aliases } = compile('production')

    for await (const resource of build(project.entry, {
      ...project.build,
      readModule,
      aliases,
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

    keep(out, selected.device.host, built)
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

  app.on('stdout', (line) => console.log(line)).on('stderr', (line) => console.error(line))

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

// The app a build leaves is named as the platform wants it, so the run keeps
// where it is and reads it back the next time. The manifest is suffixed as
// bare-build writes the app into a directory named for its host.
function keep(out, host, app) {
  fs.mkdirSync(out, { recursive: true })

  fs.writeFileSync(path.join(out, `${host}.json`), JSON.stringify({ app }))
}

function kept(out, host) {
  let app = null

  try {
    app = JSON.parse(fs.readFileSync(path.join(out, `${host}.json`), 'utf8')).app
  } catch {
    return null
  }

  return fs.existsSync(app) ? app : null
}
