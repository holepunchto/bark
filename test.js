const test = require('brittle')
const os = require('os')
const path = require('path')
const { pathToFileURL } = require('url')
const pack = require('bare-refresh-build/pack')
const Bundle = require('bare-bundle')
const config = require('./lib/config')
const transforms = require('./lib/transforms')

const fixtures = path.join(__dirname, 'test', 'fixtures')

test('config from a function of the target, with defaults from package.json', async (t) => {
  const base = path.join(fixtures, 'function')

  const result = await config(base, { platform: 'ios', mode: 'dev' })

  t.alike(result, {
    entry: path.join(base, 'app.js'),
    name: 'fixture',
    identifier: 'to.holepunch.ios.dev',
    runtime: pathToFileURL(require.resolve('bare-native/runtime')).href,
    watch: [],
    transforms: [],
    build: { sign: true }
  })
})

test('config without an identifier', async (t) => {
  await t.exception(config(path.join(fixtures, 'missing-identifier'), {}), /must set an identifier/)
})

test('app entry points leave the tooling out of the bundle', async (t) => {
  const host = `${os.platform()}-${os.arch()}`

  for (const entry of ['index.js', 'hot.js']) {
    const { files } = await pack({ entry: path.join(__dirname, entry), host })

    const tooling = files.filter(
      (file) =>
        file.startsWith(path.join(__dirname, 'lib')) ||
        /node_modules[/\\](bare-device|paparam|bare-native-test|bare-native-query|bare-tap|bare-pointer|bare-animation-frame|bare-bundle-lower|bare-bundle-compress)[/\\]/.test(
          file
        )
    )

    t.alike(tooling, [], entry)
  }
})

test('TypeScript and JSX modules are compiled to JavaScript', (t) => {
  const bundle = new Bundle()
    .write('/index.js', "require('react/jsx-runtime')\nrequire('./app')", {
      main: true,
      type: 'script',
      imports: { 'react/jsx-runtime': '/jsx-runtime.js', './app': '/app.tsx' }
    })
    .write('/app.tsx', 'module.exports = <View>{label as string}</View>', { type: 'script' })
    .write('/jsx-runtime.js', 'exports.jsx = () => {}', { type: 'script' })

  let result = bundle

  for (const transform of transforms({ transforms: [] })) result = transform(result)

  const app = result.read('/app.jsx').toString()

  t.ok(app.includes('require("react/jsx-runtime")'), 'with the JSX lowered')
  t.absent(app.includes(' as '), 'and the types stripped')
})

// The commands only run in Node.js.
const isNode = typeof Bare === 'undefined'

test('a created app is configured for each platform', { skip: !isNode }, async (t) => {
  const create = require('./lib/commands/create')

  const base = path.join(await t.tmp(), "Bob's App")

  silently(() => create({ dir: base, identifier: 'com.example.bob' }))

  const ios = await config(base, { platform: 'ios', device: null, hosts: ['ios-arm64'] })
  const darwin = await config(base, { platform: 'darwin', device: null, hosts: ['darwin-arm64'] })

  t.is(ios.name, "Bob's App")
  t.is(ios.build.provisioningProfile, 'App.mobileprovision')
  t.absent(darwin.build.provisioningProfile)
})

test('an app is not created over another', { skip: !isNode }, async (t) => {
  const create = require('./lib/commands/create')

  const base = await t.tmp()

  require('fs').writeFileSync(path.join(base, 'index.js'), '')

  t.exception(() => create({ dir: base }), /is not empty/)
})

function silently(fn) {
  const log = console.log

  console.log = () => {}

  try {
    return fn()
  } finally {
    console.log = log
  }
}
