const { pathToFileURL } = require('url')
const { resolve } = require('bare-module-traverse')
const pack = require('bare-pack')
const { listPrefix, resolveModule } = require('bare-pack/fs')

const BARK = /\/node_modules\/(bark|bare-native|bare-native-react)\/index\.js$/
const NATIVE = /\/node_modules\/bare-native\/index\.js$/

// What `bare-native-react` itself uses.
const ALWAYS = [
  'Appearance',
  'Dimensions',
  'Keyboard',
  'ScrollView',
  'Text',
  'TextFragment',
  'View',
  'Window'
]

// Leaves the parts of `bare-native` that the app does not name out of its index, so that neither
// the packer nor the linker, which both follow what they read, finds them.
module.exports = async function trim(project, { hosts, readModule, aliases }) {
  const { preflight, link = [], defer } = project.build

  let app = ''

  for (const entry of [project.entry, preflight, ...link].filter(Boolean)) {
    const bundle = await pack(
      pathToFileURL(entry),
      { hosts, linked: true, defer, aliases, resolve: resolve.bare },
      (url) => (BARK.test(url.pathname) ? '' : readModule(url)),
      listPrefix,
      resolveModule
    )

    for (const key of bundle.keys()) app += bundle.read(key)
  }

  return async function (url) {
    const source = await readModule(url)

    if (!NATIVE.test(url.pathname)) return source

    return String(source).replace(/^exports\.(\w+) = .+\n/gm, (line, name) =>
      ALWAYS.includes(name) || names(app, name) ? line : ''
    )
  }
}

// Whether the source has the name of a part, such as `WebView`, or of its element, `'web-view'`.
function names(source, part) {
  const element = part.replace(/\B[A-Z]/g, '-$&').toLowerCase()

  return new RegExp(`\\b${part}\\b|(['"\`])${element}\\1`).test(source)
}
