const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')

module.exports = async function config(base, target) {
  const file = path.join(base, 'bark.config.js')

  if (!fs.existsSync(file)) throw new Error(`No bark.config.js in ${base}`)

  let config = load(file)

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
    build = {}
  } = config

  if (!name) throw new Error('bark.config.js must set a name')
  if (!identifier) throw new Error('bark.config.js must set an identifier')

  return { entry: path.resolve(base, entry), name, identifier, runtime, watch, transforms, build }
}

function load(file) {
  const module = require(file)

  return 'default' in module ? module.default : module
}

function readPackage(base) {
  try {
    return JSON.parse(fs.readFileSync(path.join(base, 'package.json'), 'utf8'))
  } catch (err) {
    if (err.code === 'ENOENT') return {}
    throw err
  }
}
