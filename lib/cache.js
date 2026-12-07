const path = require('path')

// What Bark builds that doesn't ship, kept apart from the caches of other
// tools.
module.exports = function cache(base, ...parts) {
  return path.join(base, '.cache', 'bark', ...parts)
}
