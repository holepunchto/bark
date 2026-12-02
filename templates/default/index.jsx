const { render, Window } = require('bark')
const App = require('./app')

const window = new Window(400, 300)

render(<App />, window, { module })

window.show()
