const loop = require('bare-refresh-loop')
const transport = require('bare-refresh-transport-tcp')
const config = require('../config')
const assets = require('../assets')
const transforms = require('../transforms')
const target = require('../target')
const compile = require('../compile')
const cache = require('../cache')

const DEVTOOLS_PORT = 8097

module.exports = async function* dev(opts = {}) {
  const { base = process.cwd(), platform, device, port = 9000, args = [], signal = null } = opts

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`Port must be a number from 1 to 65535, got '${port}'`)
  }

  const selected = await target({ platform, device, mode: 'dev' })

  const project = await config(base, selected)

  const devtools = { host: await selected.device.reverse(DEVTOOLS_PORT), port: DEVTOOLS_PORT }

  const { readModule, aliases } = compile('development', project.constants)

  const unwatch = assets.watch(project.assets)

  try {
    for await (const event of loop({
      entry: project.entry,
      preload: [require.resolve('bare-native-react/refresh')],
      readModule,
      aliases,
      base,
      device: selected.device,
      port,
      out: cache(base, 'dev'),
      staging: cache(base, 'dev', 'staging'),
      name: project.name,
      identifier: project.identifier,
      runtime: project.runtime,
      build: project.build,
      transforms: transforms(project),
      transport,
      prepare: () => assets.write(project.assets),
      attach: [[require.resolve('../dev/attach'), { devtools }]],
      watching: project.watch,
      args,
      signal
    })) {
      const translated = translate(event, selected.device)

      if (translated !== null) yield translated
    }
  } finally {
    unwatch()
  }
}

function translate(event, device) {
  switch (event.type) {
    case 'pack':
      return { type: 'pack', host: event.host }
    case 'build':
      return { type: 'build', out: event.out }
    case 'listen':
      return { type: 'serve', port: event.port }
    case 'launch':
      return { type: 'launch', device: event.app === null ? null : device.name, out: event.out }
    case 'watch':
      return { type: 'watch', files: event.files.length }
    case 'connection':
      return { type: 'connect' }
    case 'update':
      return { type: 'update' }
    case 'error':
      return { type: 'failure', error: event.error, message: event.error.message }
    case 'report':
      return { type: 'failure', error: event.report, message: event.message }
    case 'stdout':
    case 'stderr':
      return { type: event.type, line: event.line }
    default:
      return null
  }
}
