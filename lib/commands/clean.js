const fs = require('fs')
const path = require('path')
const cache = require('../cache')

module.exports = async function* clean(opts = {}) {
  const { base = process.cwd() } = opts

  if (!fs.existsSync(path.join(base, 'bark.config.js'))) {
    throw new Error(`No bark.config.js in ${base}`)
  }

  for (const dir of [path.join(base, 'out'), cache(base)]) {
    if (!fs.existsSync(dir)) continue

    await fs.promises.rm(dir, { recursive: true, force: true })

    yield { type: 'remove', path: dir }
  }

  // The caches of other tools may share it.
  await fs.promises.rmdir(path.dirname(cache(base))).catch(() => {})
}
