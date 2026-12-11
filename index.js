const { Window } = require('bare-native')

const react = require('bare-native-react')

exports.render = react
exports.unmount = react.unmount
exports.useWindow = react.useWindow
exports.useColorScheme = react.useColorScheme
exports.useWindowDimensions = react.useWindowDimensions
exports.useKeyboard = react.useKeyboard
exports.createPortal = react.createPortal

exports.Window = Window

exports.View = react.View
exports.Text = react.Text
exports.Image = react.Image
exports.TextInput = react.TextInput
exports.ScrollView = react.ScrollView
exports.WebView = react.WebView
exports.Switch = react.Switch
exports.ActivityIndicator = react.ActivityIndicator
exports.Pressable = react.Pressable
exports.ErrorBoundary = react.ErrorBoundary

exports.FlatList = react.FlatList
exports.SectionList = react.SectionList
exports.VirtualizedList = react.VirtualizedList

exports.StyleSheet = react.StyleSheet
exports.Alert = react.Alert
exports.Application = react.Application
exports.Appearance = react.Appearance
exports.Clipboard = react.Clipboard
exports.Dimensions = react.Dimensions
exports.Keyboard = react.Keyboard
