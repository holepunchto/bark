const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')
const load = require('./load')
const assets = require('./assets')

module.exports = async function config(base, target) {
  const file = path.join(base, 'bark.config.js')

  if (!fs.existsSync(file)) throw new Error(`No bark.config.js in ${base}`)

  let config = await load(file)

  if (typeof config === 'function') config = await config(target)

  const pkg = readPackage(base)

  const {
    entry = pkg.main || 'index',
    name = pkg.name,
    identifier,
    // As a location, which every consumer accepts and some resolve from.
    runtime = pathToFileURL(require.resolve('bare-native/runtime')).href,
    watch = [],
    transforms = [],
    assets: maps = {},
    constants = {},
    build = {}
  } = config

  if (!name) throw new Error('bark.config.js must set a name')
  if (!identifier) throw new Error('bark.config.js must set an identifier')

  for (const [key, value] of Object.entries(constants)) {
    if (!/^[A-Za-z_$][\w$]*$/.test(key)) {
      throw new Error(`bark.config.js sets the constant '${key}', which is not a name`)
    }

    if (JSON.stringify(value) === undefined) {
      throw new Error(`The constant '${key}' of bark.config.js must be a JSON value`)
    }
  }

  return {
    entry: path.resolve(base, entry),
    name,
    identifier,
    // As bare-build resolves it for the metadata of the platform.
    version: build.version || pkg.version || '1.0.0',
    runtime,
    watch,
    transforms,
    assets: assets.resolve(base, maps),
    constants,
    build
  }
}

function readPackage(base) {
  try {
    return JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8'))
  } catch (err) {
    if (err.code === 'ENOENT') return {}
    throw err
  }
}
