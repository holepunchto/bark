const { useState } = require('react')
const { View, Text, TextInput, Pressable, FlatList, StyleSheet, useColorScheme } = require('bark')

const palettes = {
  light: { background: '#ffffff', text: '#1c1c1e', muted: '#8e8e93', accent: '#0a84ff' },
  dark: { background: '#1c1c1e', text: '#f2f2f7', muted: '#8e8e93', accent: '#0a84ff' }
}

const styles = StyleSheet.create({
  // Keeps the content clear of the status bar, notches and the home indicator.
  app: {
    flexGrow: 1,
    paddingTop: 'env(safe-area-inset-top)',
    paddingRight: 'env(safe-area-inset-right)',
    paddingBottom: 'env(safe-area-inset-bottom)',
    paddingLeft: 'env(safe-area-inset-left)'
  },
  content: { flexGrow: 1, padding: 16, gap: 12 },
  title: { fontSize: 24, fontWeight: 'bold' },
  form: { flexDirection: 'row', gap: 8 },
  input: { flex: 1, padding: 8, borderWidth: 1, borderRadius: 6 },
  button: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6 },
  buttonText: { color: '#ffffff' },
  list: { flexGrow: 1 },
  item: { paddingVertical: 8 },
  done: { textDecorationLine: 'line-through' },
  footer: { flexDirection: 'row', justifyContent: 'space-between' }
})

function Button({ title, color, onPress }) {
  return (
    <Pressable onPress={onPress} style={[styles.button, { backgroundColor: color }]}>
      <Text style={styles.buttonText}>{title}</Text>
    </Pressable>
  )
}

function Todo({ todo, colors, onToggle }) {
  return (
    <Pressable onPress={() => onToggle(todo.id)} style={styles.item}>
      <Text style={[{ color: todo.done ? colors.muted : colors.text }, todo.done && styles.done]}>
        {todo.title}
      </Text>
    </Pressable>
  )
}

module.exports = function App({ initial = [] }) {
  const colors = palettes[useColorScheme()]

  const [todos, setTodos] = useState(initial)
  const [draft, setDraft] = useState('')

  const add = () => {
    const title = draft.trim()

    if (title === '') return

    setTodos([...todos, { id: Date.now(), title, done: false }])
    setDraft('')
  }

  const toggle = (id) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)))
  }

  const clear = () => setTodos(todos.filter((todo) => !todo.done))

  const left = todos.filter((todo) => !todo.done).length

  return (
    <View style={[styles.app, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.title, { color: colors.text }]}>Todos</Text>
        <View style={styles.form}>
          <TextInput
            value={draft}
            placeholder='What needs doing?'
            onChange={setDraft}
            onSubmit={add}
            style={[styles.input, { color: colors.text, borderColor: colors.muted }]}
          />
          <Button title='Add' color={colors.accent} onPress={add} />
        </View>
        <FlatList
          data={todos}
          keyExtractor={(todo) => String(todo.id)}
          renderItem={({ item }) => <Todo todo={item} colors={colors} onToggle={toggle} />}
          style={styles.list}
        />
        <View style={styles.footer}>
          <Text style={{ color: colors.muted }}>{left} left</Text>
          <Button title='Clear done' color={colors.muted} onPress={clear} />
        </View>
      </View>
    </View>
  )
}
