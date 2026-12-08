const fs = require('fs')
const path = require('path')
const { pathToFileURL } = require('url')

// Load a module of the app, such as its config, again whenever it has changed,
// and resolve with its default export. An ES module can't be dropped from the
// cache, so it's imported again under the time it was changed.
module.exports = async function load(file) {
  let loaded

  if (isModule(file)) {
    const url = pathToFileURL(file)

    url.searchParams.set('mtime', fs.statSync(file).mtimeMs)

    loaded = await import(url.href)
  } else {
    delete require.cache[file]

    loaded = require(file)
  }

  return loaded !== null && typeof loaded === 'object' && 'default' in loaded
    ? loaded.default
    : loaded
}

function isModule(file) {
  if (file.endsWith('.mjs')) return true
  if (file.endsWith('.cjs')) return false

  return esm(path.dirname(file))
}

// Whether the nearest package.json makes `.js` files ES modules.
function esm(dir) {
  for (;;) {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).type === 'module'
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
    }

    if (dir === path.dirname(dir)) return false

    dir = path.dirname(dir)
  }
}
