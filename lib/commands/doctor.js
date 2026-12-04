const fs = require('fs')
const os = require('os')
const path = require('path')
const { styleText } = require('util')
const { devices, requirements } = require('bare-device')
const identities = require('bare-build/apple/identities')
const config = require('../config')
const target = require('../target')

const OK = 'ok'
const WARN = 'warn'
const FAIL = 'fail'

const colors = { [OK]: 'green', [WARN]: 'yellow', [FAIL]: 'red' }

module.exports = async function doctor(opts = {}) {
  const { base = process.cwd() } = opts

  const [checks, platformGroups] = await Promise.all([project(base), platforms()])

  const groups = [['Project', checks], ...platformGroups]

  let failed = false

  for (const [name, checks] of groups) {
    console.log(name)

    for (const [status, message] of checks) {
      console.log(`  ${styleText(colors[status], status.padEnd(4))}  ${message}`)

      if (status === FAIL) failed = true
    }
  }

  if (failed) process.exitCode = 1
}

async function project(base) {
  if (!fs.existsSync(path.join(base, 'bark.config.js'))) {
    return [[WARN, `No bark.config.js in ${base}, so the project is not checked`]]
  }

  const checks = []

  try {
    await config(base, await target({ mode: 'dev' }))

    checks.push([OK, 'bark.config.js loads'])
  } catch (err) {
    checks.push([FAIL, `bark.config.js does not load: ${err.message}`])
  }

  // React and bare-native both keep state that a second copy would not share,
  // such as the renderer React talks to and the views bare-native has made.
  const renderer = path.dirname(require.resolve('bare-native-react/package'))

  checks.push(single('react', [base, renderer]))
  checks.push(single('bare-native', [path.join(__dirname, '..', '..'), renderer]))

  return checks
}

function single(name, from) {
  const found = new Set()

  for (const dir of from) {
    try {
      found.add(fs.realpathSync(require.resolve(name, { paths: [dir] })))
    } catch {
      return [FAIL, `${name} cannot be found from ${dir}`]
    }
  }

  if (found.size > 1) {
    return [FAIL, `${name} is installed more than once: ${[...found].join(', ')}`]
  }

  return [OK, `One copy of ${name}`]
}

const names = { darwin: 'macOS', ios: 'iOS', android: 'Android', linux: 'Linux', win32: 'Windows' }

// The devices that can be used for each platform, after what using them needs.
async function platforms() {
  const groups = new Map()

  const group = (platform) => {
    if (!groups.has(platform)) groups.set(platform, [])

    return groups.get(platform)
  }

  const [needed, found, signed] = await Promise.all([
    requirements(),
    devices(),
    os.platform() === 'darwin' ? signing() : null
  ])

  for (const { platform, met, message } of needed) {
    group(platform).push([met ? OK : WARN, message])
  }

  for (const platform of new Set([...groups.keys(), ...found.map((device) => device.platform)])) {
    const n = found.filter((device) => device.platform === platform).length

    group(platform).push([n > 0 ? OK : WARN, `${n} device${n === 1 ? '' : 's'}`])
  }

  if (signed !== null) group('ios').push(signed)

  return [...groups].map(([platform, checks]) => [names[platform] || platform, checks])
}

async function signing() {
  try {
    const n = (await identities()).length

    if (n === 0) return [WARN, 'No signing identities, so nothing can run on an iPhone or iPad']

    return [OK, `${n} signing ${n === 1 ? 'identity' : 'identities'}`]
  } catch (err) {
    return [WARN, `Signing identities could not be listed: ${err.message}`]
  }
}
