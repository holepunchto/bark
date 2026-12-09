const fs = require('fs')
const path = require('path')

const identifier = /^[A-Za-z_$][\w$]*$/

const modules = {
  '.js': { types: '.d.ts' },
  '.mjs': { types: '.d.mts', esm: true },
  '.cjs': { types: '.d.cts', esm: false }
}

// Check the `assets` of the config, resolving every path against `base`.
exports.resolve = function resolve(base, assets) {
  if (typeof assets !== 'object' || assets === null) {
    throw new Error('The assets of bark.config.js must be an object')
  }

  const result = {}

  for (const [file, exported] of Object.entries(assets)) {
    const out = path.resolve(base, file)

    if (!Object.hasOwn(modules, path.extname(out))) {
      throw new Error(`Asset map '${file}' must be a .js, .mjs or .cjs file`)
    }

    if (typeof exported !== 'object' || exported === null) {
      throw new Error(`Asset map '${file}' must map names to files`)
    }

    const resolved = {}

    for (const [name, pattern] of Object.entries(exported)) {
      if (!identifier.test(name)) {
        throw new Error(`Asset map '${file}' exports '${name}', which is not a name`)
      }

      if (typeof pattern !== 'string') {
        throw new Error(`Asset '${name}' of '${file}' must be a path`)
      }

      if (path.dirname(pattern).includes('*') || path.basename(pattern).split('*').length > 2) {
        throw new Error(`Asset '${name}' of '${file}' may only hold one * in its file name`)
      }

      resolved[name] = path.resolve(base, pattern)
    }

    result[out] = resolved
  }

  return result
}

// Write each asset map and its types, unless they're already as they'd be
// written, as `bark dev` refreshes the app whenever one changes.
exports.write = function write(maps) {
  for (const [out, exported] of Object.entries(maps)) {
    const { esm = isModule(out), types } = modules[path.extname(out)]

    const values = Object.entries(exported).map(([name, pattern]) => ({
      name,
      pattern,
      files: files(pattern)
    }))

    update(out, source(out, values, esm))
    update(out.slice(0, -path.extname(out).length) + types, declarations(values))
  }
}

// Write the asset maps again whenever a file is added to or removed from a
// directory that one of them globs.
exports.watch = function watch(maps) {
  const directories = new Set()

  for (const exported of Object.values(maps)) {
    for (const pattern of Object.values(exported)) {
      if (pattern.includes('*')) directories.add(path.dirname(pattern))
    }
  }

  const watchers = []

  for (const directory of directories) {
    try {
      watchers.push(fs.watch(directory, () => rewrite(maps)))
    } catch {
      continue
    }
  }

  return () => {
    for (const watcher of watchers) watcher.close()
  }
}

// What goes wrong is left for the next pack to report, as it writes the maps
// again before it starts.
function rewrite(maps) {
  try {
    exports.write(maps)
  } catch {}
}

// The files that a pattern names, keyed by what its `*` matches, or the file
// itself without a key if it has none.
function files(pattern) {
  if (!pattern.includes('*')) return null

  const [before, after] = path.basename(pattern).split('*')
  const directory = path.dirname(pattern)
  const result = []

  let names

  try {
    names = fs.readdirSync(directory, { withFileTypes: true })
  } catch {
    return result
  }

  for (const entry of names) {
    const { name } = entry

    if (!entry.isFile() || name.startsWith('.')) continue
    if (name.length < before.length + after.length) continue
    if (!name.startsWith(before) || !name.endsWith(after)) continue

    result.push({
      key: name.slice(before.length, name.length - after.length),
      file: path.join(directory, name)
    })
  }

  return result.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
}

function source(out, values, esm) {
  const resolve = esm ? 'import.meta.asset' : 'require.asset'
  const asset = (file) => `${resolve}(${quote(specifier(out, file))})`

  const lines = ['// Written by Bark from the assets of bark.config.js.', '']

  for (const { name, pattern, files } of values) {
    const prefix = esm ? `export const ${name} =` : `exports.${name} =`

    if (files === null) {
      lines.push(`${prefix} ${asset(pattern)}`, '')
    } else {
      lines.push(`${prefix} ${object(files, ({ file }) => asset(file))}`, '')
    }
  }

  return lines.join('\n')
}

function declarations(values) {
  const lines = ['// Written by Bark from the assets of bark.config.js.', '']

  for (const { name, files } of values) {
    const type = files === null ? 'string' : object(files, () => 'string', 'readonly ')

    lines.push(`export declare const ${name}: ${type}`, '')
  }

  return lines.join('\n')
}

// Keys are quoted only when one of them must be, as Prettier leaves them.
function object(files, value, modifier = '') {
  if (files.length === 0) return '{}'

  const quoted = files.some(({ key }) => !identifier.test(key))
  const separator = modifier ? '' : ','

  const entries = files.map(
    (file) => `  ${modifier}${quoted ? quote(file.key) : file.key}: ${value(file)}`
  )

  return `{\n${entries.join(separator + '\n')}\n}`
}

function quote(value) {
  return "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
}

function specifier(from, to) {
  const result = path.relative(path.dirname(from), to).split(path.sep).join('/')

  return result.startsWith('.') ? result : './' + result
}

function update(file, contents) {
  try {
    if (fs.readFileSync(file, 'utf8') === contents) return
  } catch {}

  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, contents)
}

// A `.js` file is an ES module if the closest `package.json` says so.
function isModule(file) {
  let dir = path.dirname(file)

  for (;;) {
    try {
      return JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).type === 'module'
    } catch (err) {
      if (err.code !== 'ENOENT') throw err
    }

    const parent = path.dirname(dir)

    if (parent === dir) return false

    dir = parent
  }
}
