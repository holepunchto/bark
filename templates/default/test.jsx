const { createRef } = require('react')
const { test, mount, pointer, afterAnimationFrame } = require('bark/test')
const App = require('./app')

test('pressing the button counts the presses', async (t) => {
  const text = createRef()

  await mount(t, <App textRef={text} />)

  await pointer(t).tap(text.current)
  await afterAnimationFrame()

  t.strictEqual(text.current.text, 'Presses: 1')
})
