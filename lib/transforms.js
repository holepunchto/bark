const typeStrip = require('bare-bundle-type-strip')
const lower = require('bare-bundle-lower')
const compress = require('bare-bundle-compress')

// The transforms of the application bundle: Types are stripped and JSX is
// lowered first, so that the transforms of the project only see JavaScript.
module.exports = function transforms(project, opts = {}) {
  const { minify = false } = opts

  const result = [typeStrip, jsx, ...project.transforms]

  if (minify) result.push(compress)

  return result
}

function jsx(bundle) {
  return lower(bundle, { target: 'esnext' })
}
