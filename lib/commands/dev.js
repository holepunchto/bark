const loop = require('bare-refresh-loop')
const transport = require('bare-refresh-transport-tcp')
const config = require('../config')
const transforms = require('../transforms')
const target = require('../target')
const compile = require('../compile')
const cache = require('../cache')
const onexit = require('../exit')
const { status, failure, location } = require('../output')

const DEVTOOLS_PORT = 8097

module.exports = async function dev(opts = {}) {
  const { base = process.cwd(), platform, device, port } = opts

  const selected = await target({ platform, device, mode: 'dev' })

  const project = await config(base, selected)

  const devtools = { host: await selected.device.reverse(DEVTOOLS_PORT), port: DEVTOOLS_PORT }

  let app = null

  // The loop only stops between events, so the app is closed here instead of
  // by returning from it.
  onexit(async () => {
    if (app !== null) await app.close()
  })

  const { readModule, aliases } = compile('development')

  for await (const event of loop({
    entry: project.entry,
    preload: [require.resolve('bare-native-react/refresh')],
    readModule,
    aliases,
    base,
    device: selected.device,
    port,
    out: cache(base, 'dev', selected.device.host),
    staging: cache(base, 'dev', 'staging'),
    name: project.name,
    identifier: project.identifier,
    runtime: project.runtime,
    build: project.build,
    transforms: transforms(project),
    transport,
    attach: [[require.resolve('../dev/attach'), { devtools }]],
    watching: project.watch
  })) {
    if (event.type === 'launch') app = event.app

    print(event, selected.device)
  }
}

function print(event, device) {
  switch (event.type) {
    case 'pack':
      return status(`Packing for ${event.host}`)
    case 'build':
      return status(`Building into ${location(event.out)}`)
    case 'listen':
      return status(`Serving updates on port ${event.port}`)
    case 'launch':
      if (event.app === null) return status(`Built into ${location(event.out)}, launch it yourself`)
      return status(`Launched on ${device.name}`)
    case 'watch':
      return status(`Watching ${event.files.length} files`)
    case 'connection':
      return status('App connected')
    case 'update':
      return status('App updated')
    case 'error':
      return failure(event.error.message)
    case 'report':
      return failure(event.message)
    case 'stdout':
      return console.log(event.line)
    case 'stderr':
      return console.error(event.line)
  }
}
