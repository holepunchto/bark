const { useState } = require('react')
const { View, Text, Pressable } = require('bark')

module.exports = function App({ textRef = null }) {
  const [count, setCount] = useState(0)

  return (
    <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable onPress={() => setCount(count + 1)} style={{ padding: 16 }}>
        <Text ref={textRef}>Presses: {count}</Text>
      </Pressable>
    </View>
  )
}
