const overlay = require('bare-native/overlay')
const devtools = require('bare-native-react/devtools')

module.exports = function attach(refresh, opts = {}) {
  overlay(refresh)
  devtools(refresh, opts.devtools)
}
