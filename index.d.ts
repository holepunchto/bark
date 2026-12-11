import react = require('bare-native-react')

export { Window } from 'bare-native'

export { react as render }

export import unmount = react.unmount
export import useWindow = react.useWindow
export import useColorScheme = react.useColorScheme
export import useWindowDimensions = react.useWindowDimensions
export import useKeyboard = react.useKeyboard
export import createPortal = react.createPortal

export import View = react.View
export import Text = react.Text
export import Image = react.Image
export import TextInput = react.TextInput
export import ScrollView = react.ScrollView
export import WebView = react.WebView
export import Switch = react.Switch
export import ActivityIndicator = react.ActivityIndicator
export import Pressable = react.Pressable
export import ErrorBoundary = react.ErrorBoundary

export import FlatList = react.FlatList
export import SectionList = react.SectionList
export import VirtualizedList = react.VirtualizedList

export import StyleSheet = react.StyleSheet
export import Alert = react.Alert
export import Application = react.Application
export import Appearance = react.Appearance
export import Clipboard = react.Clipboard
export import Dimensions = react.Dimensions
export import Keyboard = react.Keyboard

export type {
  ActivityIndicatorProps,
  AnchorProp,
  ComponentOrElement,
  ElementProps,
  ErrorBoundaryProps,
  FlatListProps,
  Frame,
  ImageProps,
  KeyPressEvent,
  ListHandle,
  ListProps,
  ListRenderItemInfo,
  Point,
  PointerEvent,
  PressableProps,
  RenderOptions,
  ScrollViewProps,
  SectionBase,
  SectionListProps,
  SectionListRenderItemInfo,
  Selection,
  Size,
  Style,
  StyleProp,
  SwitchProps,
  TextInputProps,
  TextProps,
  ViewProps,
  VirtualizedListProps,
  WebViewProps
} from 'bare-native-react'
