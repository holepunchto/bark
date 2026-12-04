const { styleText } = require('util')

exports.status = function status(message) {
  console.log(styleText('dim', message))
}

exports.failure = function failure(message) {
  console.error(styleText('red', `\n${message}\n`))
}
