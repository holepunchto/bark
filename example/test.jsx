const { test, mount, pointer, screen, waitForElementToBeRemoved } = require('bark/test')
const App = require('./app')

const todos = [
  { id: 1, title: 'Write the app', done: false },
  { id: 2, title: 'Test the app', done: false }
]

test('pressing a todo marks it done', async (t) => {
  await mount(t, <App initial={todos} />)

  t.ok(screen.getByText('2 left'))

  await pointer(t).tap(screen.getByText('Write the app'))

  t.ok(await screen.findByText('1 left'))
})

test('clearing removes the todos that are done', async (t) => {
  await mount(t, <App initial={todos} />)

  const press = pointer(t)

  await press.tap(screen.getByText('Test the app'))
  await screen.findByText('1 left')

  await press.tap(screen.getByText('Clear done'))
  await waitForElementToBeRemoved(() => screen.queryByText('Test the app'))

  t.ok(screen.getByText('Write the app'))
})

test('a new todo starts out empty', async (t) => {
  await mount(t, <App initial={todos} />)

  t.strictEqual(screen.getByPlaceholderText('What needs doing?').value, '')
})
