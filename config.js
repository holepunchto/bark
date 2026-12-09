const config = require('./lib/config')

// Resolve the options that the `bark.config.js` in `base` sets for `context`.
exports.resolve = function resolve(base, context) {
  return config(base, context)
}
