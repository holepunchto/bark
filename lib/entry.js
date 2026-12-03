const fs = require('fs')
const path = require('path')

// React reads `process.env.NODE_ENV` as it loads, and Bare has no `process`
// global, so the app is wrapped in an entry that defines one first. Lowered
// JSX imports the runtime of React, so the entry also brings the runtime of
// the app into the bundle for it to resolve. In development, React Refresh
// has to be set up before the renderer loads and before any module of the app
// is evaluated, so the entry does that too.
module.exports = function generate(base, entry, env = 'production') {
  const dir = path.join(base, '.bark')

  fs.mkdirSync(dir, { recursive: true })

  const wrapper = path.join(dir, `${env}.cjs`)

  let source =
    `globalThis.process ??= { env: { NODE_ENV: ${JSON.stringify(env)} } }\n\n` +
    `require.resolve('react/jsx-runtime')\n\n`

  if (env === 'development') {
    source += `require(${JSON.stringify(relative(dir, require.resolve('./dev/refresh')))})\n\n`
  }

  source += `require(${JSON.stringify(relative(dir, entry))})\n`

  fs.writeFileSync(wrapper, source)

  return wrapper
}

// A specifier is separated by `/` on every platform.
function relative(from, to) {
  const result = path.relative(from, to).split(path.sep).join('/')

  return result.startsWith('.') ? result : './' + result
}
