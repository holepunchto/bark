const fs = require('fs')
const { fileURLToPath } = require('url')
const typeStrip = require('bare-bundle-type-strip/module')
const lower = require('bare-bundle-lower/module')
const compress = require('bare-bundle-compress/module')

// A module is stored by the extension it is compiled to, which is what the
// packer types it by.
const aliases = {
  '.ts': '.js',
  '.cts': '.cjs',
  '.mts': '.mjs',
  '.tsx': '.js',
  '.jsx': '.js'
}

// The modules that Bark fills in as it builds the app.
const filled = new Map([
  [fs.realpathSync(require.resolve('../constants')), (project) => project.constants],
  [
    fs.realpathSync(require.resolve('../manifest')),
    ({ name, identifier, version }) => ({ name, identifier, version })
  ]
])

// Modules are compiled to JavaScript as they are read, so that the packer
// sees what they import once compiled, such as the runtime of React that
// lowered JSX imports.
module.exports = function compile(env, project) {
  return {
    aliases,
    async readModule(url) {
      const fill = filledModule(url)

      if (fill !== null) return exportsSource(fill(project))

      const source = await read(url)

      if (source === null) return null

      return compileModule(url, source, env)
    }
  }
}

function filledModule(url) {
  if (url.protocol !== 'file:' || !url.pathname.endsWith('.js')) return null

  try {
    return filled.get(fs.realpathSync(fileURLToPath(url))) || null
  } catch {
    return null
  }
}

// Each value is assigned on its own, so that an ES module can import it by
// name.
function exportsSource(values) {
  return Object.entries(values)
    .map(([name, value]) => `exports.${name} = ${JSON.stringify(value)}\n`)
    .join('')
}

function compileModule(url, source, env) {
  let result = typeStrip(url, source)

  url = withExtension(url, result.extension)

  result = lower(url, result.source, { target: 'esnext' })

  url = withExtension(url, result.extension)

  // React reads `process.env.NODE_ENV` as it loads, and Bare has no `process`
  // global, so it is replaced where it is read.
  if (result.source.includes('process.env.NODE_ENV')) {
    result = compress(url, result.source, {
      whitespace: false,
      comments: false,
      mangle: false,
      compress: false,
      defines: { 'process.env.NODE_ENV': JSON.stringify(env) }
    })
  }

  return result.source
}

function withExtension(url, extension) {
  const result = new URL(url)

  result.pathname = result.pathname.replace(/\.[a-z]+$/, extension)

  return result
}

async function read(url) {
  try {
    return await fs.promises.readFile(url)
  } catch {
    return null
  }
}
