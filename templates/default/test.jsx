const { test, mount, pointer, screen } = require('bark/test')
const App = require('./app')

test('pressing the button counts the presses', async (t) => {
  await mount(t, <App />)

  await pointer(t).tap(screen.getByText('Presses: 0'))

  t.ok(await screen.findByText('Presses: 1'))
})
