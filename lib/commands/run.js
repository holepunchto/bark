const build = require('bare-build')
const config = require('../config')
const assets = require('../assets')
const transforms = require('../transforms')
const target = require('../target')
const compile = require('../compile')
const cache = require('../cache')
const channel = require('../channel')

module.exports = async function* run(opts = {}) {
  const { base = process.cwd(), platform, device, args = [], signal = null } = opts

  const selected = await target({ platform, device, mode: 'run' })

  const project = await config(base, selected)

  assets.write(project.assets)

  const out = cache(base, 'run')

  yield { type: 'build', out }

  let built = null

  const { readModule, aliases } = compile('production', project.constants)

  for await (const resource of build(project.entry, {
    ...project.build,
    readModule,
    aliases,
    base,
    name: project.name,
    identifier: project.identifier,
    hosts: selected.hosts,
    out,
    runtime: project.runtime,
    transforms: transforms(project),
    // Only an app can be installed and launched.
    package: false,
    standalone: false
  })) {
    if (resource.type === 'app') built = resource.path
  }

  if (signal !== null && signal.aborted) return

  await selected.device.install(built)

  const app = await selected.device.launch(built, { activate: true, args })

  const events = channel()

  app
    .on('stdout', (line) => events.push({ type: 'stdout', line }))
    .on('stderr', (line) => events.push({ type: 'stderr', line }))

  Promise.all([app.exited, app.ended]).then(events.close)

  // The app is closed as the generator ends.
  const stop = () => events.close()

  if (signal !== null) signal.addEventListener('abort', stop, { once: true })

  try {
    if (signal !== null && signal.aborted) return

    yield { type: 'launch', device: selected.device.name }

    yield* events

    // Closing the app ends the process that ran it, whose exit says nothing
    // about the app.
    if (signal !== null && signal.aborted) return

    const { code, signal: by } = await app.exited

    yield { type: 'exit', code, signal: by }
  } finally {
    if (signal !== null) signal.removeEventListener('abort', stop)

    await app.close()
  }
}
