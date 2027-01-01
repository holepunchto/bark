const test = require('brittle')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { pathToFileURL } = require('url')
const pack = require('bare-refresh-build/pack')
const config = require('./lib/config')
const compile = require('./lib/compile')
const trim = require('./lib/trim')

const fixtures = path.join(__dirname, 'test', 'fixtures')

test('config from a function of the target, with defaults from package.json', async (t) => {
  const base = path.join(fixtures, 'function')

  const result = await config(base, { platform: 'ios', mode: 'dev' })

  t.alike(result, {
    entry: path.join(base, 'app.js'),
    name: 'fixture',
    identifier: 'to.holepunch.ios.dev',
    version: '1.0.0',
    runtime: pathToFileURL(require.resolve('bare-native/runtime')).href,
    watch: [],
    transforms: [],
    assets: {},
    constants: {},
    build: { sign: true }
  })
})

test('config without an identifier', async (t) => {
  await t.exception(config(path.join(fixtures, 'missing-identifier'), {}), /must set an identifier/)
})

test('config as an ES module, for a package that makes .js files ES modules', async (t) => {
  const base = await t.tmp()

  fs.writeFileSync(
    path.join(base, 'package.json'),
    '{ "name": "fixture", "type": "module", "main": "app.js" }\n'
  )
  fs.writeFileSync(
    path.join(base, 'bark.config.js'),
    'export default ({ platform }) => ({ identifier: `to.holepunch.${platform}` })\n'
  )

  const result = await config(base, { platform: 'ios', mode: 'dev' })

  t.is(result.identifier, 'to.holepunch.ios')
  t.is(result.entry, path.join(base, 'app.js'))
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

test('an app has the parts that it names', async (t) => {
  for (const source of [
    "import { WebView } from 'bark'",
    "import { WebView as Page } from 'bark'",
    "import * as bark from 'bark'\nbark.WebView",
    "const { WebView } = require('bark')",
    "require('bark').WebView",
    "import('bark').then(({ WebView }) => WebView)",
    "import './page.jsx'",
    "import './kinds.json'"
  ]) {
    const parts = await trimmed(t, {
      'index.js': `${source}\n`,
      'page.jsx': 'export const page = <web-view />\n',
      'kinds.json': '["web-view"]\n'
    })

    t.ok(
      ['View', 'WebView', 'Window'].every((name) => parts.includes(name)),
      source
    )
    t.absent(
      ['Clipboard', 'Image', 'TextInput'].some((name) => parts.includes(name)),
      source
    )
  }
})

// The commands only run in Node.js, and build and launch apps on this machine.
const isNode = typeof Bare === 'undefined'

const commands = { skip: !isNode, timeout: 5 * 60 * 1000 }
const macOS = { ...commands, skip: !isNode || os.platform() !== 'darwin' }

test('a created app is configured for each platform', commands, async (t) => {
  const base = path.join(await t.tmp(), "Bob's App")

  t.is((await bark(['create', base, '--identifier', 'com.example.bob'])).code, 0)

  const ios = await config(base, { platform: 'ios', device: null, hosts: ['ios-arm64'] })
  const simulator = await config(base, {
    platform: 'ios',
    device: null,
    hosts: ['ios-arm64-simulator']
  })
  const darwin = await config(base, { platform: 'darwin', device: null, hosts: ['darwin-arm64'] })

  t.is(ios.name, "Bob's App")
  t.is(ios.build.provisioningProfile, 'App.mobileprovision')
  t.absent(simulator.build.provisioningProfile)
  t.absent(darwin.build.provisioningProfile)
})

test('an app is not created over another', commands, async (t) => {
  const base = await t.tmp()

  fs.writeFileSync(path.join(base, 'index.js'), '')

  const { code, stderr } = await bark(['create', base])

  t.is(code, 1)
  t.ok(/is not empty/.test(stderr))
})

test('a created app passes its own tests', commands, async (t) => {
  const base = path.join(await t.tmp(), 'app')

  await bark(['create', base])

  link(base)

  t.is((await bark(['test'], { cwd: base })).code, 0)
})

test('tests that fail fail the run', commands, async (t) => {
  const base = await app(t, {
    'checks.js': "require('bark/test').test('fails', (t) => t.fail())\n"
  })

  const { code, stdout } = await bark(['test', 'checks'], { cwd: base })

  t.is(code, 1)
  t.ok(/^not ok 1 - fails$/m.test(stdout))
})

test('an app is built into the output directory', commands, async (t) => {
  const base = await app(t)

  for (const args of [[], ['--out', 'dist']]) {
    const { code, stdout } = await bark(['build', ...args], { cwd: base })

    t.is(code, 0)

    const built = path.resolve(base, /^Built (.+)$/m.exec(stdout)[1])

    // Within a directory for the platform or host it is built for.
    t.is(path.dirname(path.dirname(built)), path.join(base, args.length === 0 ? 'out' : 'dist'))
    t.ok(fs.existsSync(built))
  }
})

test('a built app runs with the parts that it uses', macOS, async (t) => {
  const { execFileSync } = require('child_process')

  const base = await app(t, {
    'package.json': '{ "name": "fixture", "main": "index.jsx" }\n',
    'index.jsx': `
      const { FlatList, render, Window } = require('bark')

      const errors = []

      console.error = (...args) => errors.push(args.join(' '))

      render(
        <view>
          <switch value />
          <FlatList data={['a']} renderItem={({ item }) => <text>{item}</text>} />
        </view>,
        new Window(200, 200)
      )

      setTimeout(() => {
        console.log(JSON.stringify(errors))
        Bare.exit(0)
      }, 500)
    `
  })

  const { stdout } = await bark(['build'], { cwd: base })
  const built = path.resolve(base, /^Built (.+)$/m.exec(stdout)[1])

  t.is(execFileSync(path.join(built, 'Contents/MacOS/fixture'), { encoding: 'utf8' }), '[]\n')
})

test('a running app prints what it prints', commands, async (t) => {
  const base = await app(t, {
    'index.js': "console.log('Hello from the app')\nBare.exit(3)\n"
  })

  const { code, stdout } = await bark(['run'], { cwd: base })

  t.ok(/^Hello from the app$/m.test(stdout))

  // macOS does not report how an app exits.
  if (os.platform() !== 'darwin') t.is(code, 3)
})

test('the arguments after -- are passed to the app', commands, async (t) => {
  const base = await app(t, {
    'index.js': 'console.log(JSON.stringify(Bare.argv.slice(1)))\nBare.exit(0)\n'
  })

  const { stdout } = await bark(['run', '--platform', os.platform(), '--', '--flag', 'a b'], {
    cwd: base
  })

  t.ok(stdout.includes('["--flag","a b"]'))
})

test('TypeScript and JSX modules are compiled as the app is built', commands, async (t) => {
  const base = await app(t, {
    'package.json': '{ "name": "fixture", "main": "index.tsx" }\n',
    'index.tsx':
      'const element: object = <view />\nconsole.log(typeof element, process.env.NODE_ENV)\nBare.exit(0)\n'
  })

  const { stdout } = await bark(['run'], { cwd: base })

  t.ok(/^object production$/m.test(stdout))
})

test('the constants of the config are built into the app', commands, async (t) => {
  const base = await app(t, {
    'package.json': '{ "name": "fixture", "type": "module", "main": "index.js" }\n',
    'bark.config.js':
      "export default { identifier: 'to.holepunch.bark.fixture', constants: { channel: 'internal', flags: { beta: true } } }\n",
    'index.js':
      "import constants, { channel } from 'bark/constants'\nconsole.log(channel, JSON.stringify(constants.flags))\nBare.exit(0)\n"
  })

  const { stdout } = await bark(['run'], { cwd: base })

  t.ok(/^internal {"beta":true}$/m.test(stdout), stdout)
})

test('the app is built with its name, identifier and version', commands, async (t) => {
  const base = await app(t, {
    'package.json': '{ "name": "fixture", "version": "2.1.0-beta.3", "main": "index.js" }\n',
    'index.js':
      "const { name, identifier, version } = require('bark/manifest')\nconsole.log(name, identifier, version)\nBare.exit(0)\n"
  })

  const { stdout } = await bark(['run'], { cwd: base })

  t.ok(/^fixture to\.holepunch\.bark\.fixture 2\.1\.0-beta\.3$/m.test(stdout), stdout)
})

test('the asset maps of the config are written before the app is built', commands, async (t) => {
  const base = await app(t, {
    'package.json': '{ "name": "fixture", "type": "module", "main": "index.js" }\n',
    'bark.config.js':
      "export default { identifier: 'to.holepunch.bark.fixture', assets: { 'lib/assets.js': { icons: 'icons/*.png', logo: 'logo.png' } } }\n",
    'index.js':
      "import { icons, logo } from './lib/assets.js'\nconsole.log(JSON.stringify(Object.keys(icons)), new URL(icons.a).protocol, new URL(logo).protocol)\nBare.exit(0)\n",
    'logo.png': 'logo'
  })

  fs.mkdirSync(path.join(base, 'icons'))
  fs.writeFileSync(path.join(base, 'icons', 'b.png'), 'b')
  fs.writeFileSync(path.join(base, 'icons', 'a.png'), 'a')

  const { stdout } = await bark(['run'], { cwd: base })

  t.ok(/^\["a","b"\] file: file:$/m.test(stdout), stdout)
})

test('a development build refreshes as files are added to an asset map', commands, async (t) => {
  const base = await app(t, {
    'package.json': JSON.stringify({
      name: 'fixture',
      main: 'index.js',
      imports: { '#hold': { linux: './hold.js', default: './none.js' } }
    }),
    'bark.config.js':
      "module.exports = { identifier: 'to.holepunch.bark.fixture', assets: { 'assets.js': { icons: 'icons/*.png' } } }\n",
    'hold.js': "require('bare-gtk/application').getDefault().hold()\n",
    'none.js': '',
    'index.js': "require('#hold')\nconsole.log(Object.keys(require('./assets').icons).join(' '))\n"
  })

  fs.mkdirSync(path.join(base, 'icons'))
  fs.writeFileSync(path.join(base, 'icons', 'a.png'), 'a')

  const dev = start(['dev', '--port', String(await freePort())], { cwd: base })

  t.teardown(() => dev.kill())

  await dev.line('a')

  fs.writeFileSync(path.join(base, 'icons', 'b.png'), 'b')

  await dev.line('a b')

  t.pass('the added file reached the app')
})

test('a development build refreshes as its files change', commands, async (t) => {
  // GTK quits an app that nothing holds, such as one without windows, so on
  // Linux the app holds itself.
  const base = await app(t, {
    'package.json': JSON.stringify({
      name: 'fixture',
      main: 'index.js',
      imports: { '#hold': { linux: './hold.js', default: './none.js' } }
    }),
    'hold.js': "require('bare-gtk/application').getDefault().hold()\n",
    'none.js': '',
    'index.js': "require('#hold')\nconsole.log(require('./message'))\n",
    'message.js': "module.exports = 'Before'\n"
  })

  const dev = start(['dev', '--port', String(await freePort())], { cwd: base })

  t.teardown(() => dev.kill())

  await dev.line('Before')

  fs.writeFileSync(path.join(base, 'message.js'), "module.exports = 'After'\n")

  await dev.line('After')

  t.pass('the edit reached the app')

  // Windows has no signal for Ctrl+C that one process can send another.
  if (os.platform() !== 'win32') t.is(await dev.interrupt(), 0, 'and stops on Ctrl+C')
})

test('a running app is closed once the signal of run is aborted', commands, async (t) => {
  const base = await app(t, {
    'index.js': "console.log('Running')\nsetInterval(() => {}, 1000)\n"
  })

  const run = require('./lib/commands/run')
  const controller = new AbortController()
  const types = []

  for await (const event of run({ base, signal: controller.signal })) {
    types.push(event.type)

    if (event.type === 'stdout' && event.line === 'Running') controller.abort()
  }

  t.ok(types.includes('stdout'))
  t.absent(types.includes('exit'), 'an app that was closed does not exit by itself')
})

test('this machine is listed as a device', commands, async (t) => {
  const { code, stdout } = await bark(['devices', '--json', '--platform', os.platform()])

  t.is(code, 0)

  const devices = JSON.parse(stdout)

  t.ok(devices.some((device) => device.kind === 'local' && device.running))
  t.ok(devices.every((device) => device.platform === os.platform()))
})

test('the doctor fails an app whose config does not load', commands, async (t) => {
  const base = await app(t, {
    'bark.config.js': "throw new Error('Broken')\n"
  })

  const { code, stdout } = await bark(['doctor'], { cwd: base })

  t.is(code, 1)
  t.ok(/bark\.config\.js does not load: Broken/.test(stdout))
})

test('clean removes what Bark has written, and nothing else', commands, async (t) => {
  const base = await app(t)

  for (const dir of ['.cache/bark/run', '.cache/other', 'out/darwin', 'dist']) {
    fs.mkdirSync(path.join(base, dir), { recursive: true })
    fs.writeFileSync(path.join(base, dir, 'file'), '')
  }

  t.is((await bark(['clean'], { cwd: base })).code, 0)

  t.alike(fs.readdirSync(base).sort(), [
    '.cache',
    'bark.config.js',
    'dist',
    'index.js',
    'node_modules',
    'package.json'
  ])
  t.alike(fs.readdirSync(path.join(base, '.cache')), ['other'])
})

test('clean refuses to remove anything outside an app', commands, async (t) => {
  const base = await t.tmp()

  fs.mkdirSync(path.join(base, 'out'))

  const { code, stderr } = await bark(['clean'], { cwd: base })

  t.is(code, 1)
  t.ok(stderr.includes('No bark.config.js'))
  t.ok(fs.existsSync(path.join(base, 'out')))
})

const bin = path.join(__dirname, 'bin.js')

function bark(args, opts = {}) {
  const child = spawn(args, opts)

  const stdout = []
  const stderr = []

  child.stdout.on('data', (data) => stdout.push(data))
  child.stderr.on('data', (data) => stderr.push(data))

  return new Promise((resolve, reject) => {
    child.on('error', reject).on('close', (code) =>
      resolve({
        code,
        stdout: Buffer.concat(stdout).toString(),
        stderr: Buffer.concat(stderr).toString()
      })
    )
  })
}

// A long running command, whose output is waited on line by line.
function start(args, opts = {}) {
  const child = spawn(args, opts)

  const lines = []
  const waiting = []

  let buffered = ''

  child.stdout.on('data', (data) => {
    const parts = (buffered + data.toString()).split(/\r?\n/)

    buffered = parts.pop()

    for (const line of parts) {
      lines.push(line)

      for (const wait of waiting) wait()
    }
  })

  const errors = []

  child.stderr.on('data', (data) => errors.push(data))

  // Everything printed so far, for a failure to show.
  const output = () =>
    [...lines, buffered, Buffer.concat(errors).toString()].filter(Boolean).join('\n')

  const closed = new Promise((resolve) => child.on('close', resolve))

  return {
    line(expected, timeout = 2 * 60 * 1000) {
      return new Promise((resolve, reject) => {
        const fail = (reason) => {
          clearTimeout(timer)

          reject(new Error(`${reason} printing '${expected}':\n${output()}`))
        }

        const timer = setTimeout(() => fail('Timed out before'), timeout)

        const wait = () => {
          if (!lines.includes(expected)) return

          clearTimeout(timer)

          waiting.splice(waiting.indexOf(wait), 1)

          resolve()
        }

        waiting.push(wait)

        closed.then(() => fail('Exited before'))

        wait()
      })
    },
    interrupt() {
      child.kill('SIGINT')

      return closed
    },
    kill() {
      if (child.exitCode === null) child.kill('SIGINT')

      return closed
    }
  }
}

function spawn(args, opts = {}) {
  const { cwd = __dirname } = opts

  return require('child_process').spawn(process.execPath, [bin, ...args], {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe']
  })
}

// The parts of `bare-native` that are left in an app.
async function trimmed(t, files) {
  const base = await app(t, files)
  const { readModule, aliases } = compile('production', {})
  const project = { entry: path.join(base, 'index.js'), build: {} }
  const read = await trim(project, { hosts: ['ios-arm64'], readModule, aliases })
  const source = await read(pathToFileURL(require.resolve('bare-native')))

  return [...String(source).matchAll(/^exports\.(\w+)/gm)].map(([, name]) => name)
}

// An app outside of this package, which resolves its dependencies from it.
async function app(t, files = {}) {
  const base = await t.tmp()

  files = {
    'package.json': '{ "name": "fixture", "main": "index.js" }\n',
    'bark.config.js': "module.exports = { identifier: 'to.holepunch.bark.fixture' }\n",
    'index.js': '',
    ...files
  }

  for (const name in files) fs.writeFileSync(path.join(base, name), files[name])

  link(base)

  return base
}

// A junction needs no privileges on Windows, and is a plain link elsewhere.
function link(base) {
  fs.symlinkSync(path.join(__dirname, 'node_modules'), path.join(base, 'node_modules'), 'junction')
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = require('net').createServer()

    server.on('error', reject).listen(0, () => {
      const { port } = server.address()

      server.close(() => resolve(port))
    })
  })
}
