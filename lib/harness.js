const AnimationFrameProvider = require('bare-animation-frame')
const Pointer = require('bare-pointer')
const { test } = require('bare-tap')
const { Window } = require('bare-native')
const render = require('bare-native-react')
const { within, waitFor, waitForElementToBeRemoved } = require('bare-native-query')

exports.test = test

exports.within = within
exports.waitFor = waitFor
exports.waitForElementToBeRemoved = waitForElementToBeRemoved

// A window cannot be closed, and iOS and Android only have one, so the tests
// share a window and render into it in turn.
let window = null

// GTK otherwise times frames by its active window, which a window that has not
// been shown yet can become.
let provider = null

// GTK and XAML only place new content on their next frame.
exports.mount = async function mount(t, element) {
  const first = window === null

  if (first) window = new Window(400, 300)

  t.teardown(() => render.unmount(window))

  await exports.update(element)

  if (first) window.show()

  await exports.afterAnimationFrame()

  return window
}

exports.update = function update(element) {
  return new Promise((resolve) => render(element, window, { callback: resolve }))
}

exports.afterAnimationFrame = function afterAnimationFrame() {
  if (provider === null) provider = new AnimationFrameProvider(window.native)

  return provider.afterAnimationFrame()
}

exports.pointer = function pointer(t) {
  const pointer = new Pointer()

  t.teardown(() => pointer.destroy())

  return {
    down: (node, x, y) => pointer.down(node.native, x, y),
    move: (node, x, y) => pointer.move(node.native, x, y),
    up: () => pointer.up(),
    tap: (node, x, y) => pointer.tap(node.native, x, y)
  }
}

exports.screen = within(() => {
  if (window === null) throw new Error('Nothing has been mounted')

  return window.contentView
})
