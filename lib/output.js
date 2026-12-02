const { styleText } = require('util')

exports.status = function status(message) {
  console.log(styleText('dim', message))
}

exports.failure = function failure(message) {
  console.error(styleText('red', `\n${message}\n`))
}

exports.lines = function lines(stream, online) {
  let buffered = ''

  stream
    .on('data', (data) => {
      const parts = (buffered + data.toString()).split(/\r?\n/)

      buffered = parts.pop()

      for (const line of parts) online(line)
    })
    .on('end', () => {
      if (buffered !== '') online(buffered)
    })
}
