const compress = require('bare-bundle-compress')

// Types are stripped and JSX is lowered as the modules are read, so the
// transforms of the project only see JavaScript.
module.exports = function transforms(project, opts = {}) {
  const { minify = false } = opts

  return minify ? [...project.transforms, compress] : project.transforms
}
