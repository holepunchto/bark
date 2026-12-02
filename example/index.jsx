const { render, Window } = require('bark')
const App = require('./app')

const window = new Window(360, 480)

render(<App />, window, { module })

window.show()
