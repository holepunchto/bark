# bark

Build native applications with Bare and React. Bark brings together <https://github.com/holepunchto/bare-native>, its React renderer, development builds that refresh as you edit, and the tools to build, run and test an app on desktop and mobile devices.

```
npm i bark react
```

## Usage

Create an app, install its dependencies, and run it on this machine:

```console
npx bark create my-app
cd my-app
npm i
npx bark dev
```

For a small app with tests, see [`example/`](example/).

### Writing an app

Everything an app needs is exported from `bark`: the React renderer, the components, `Window`, the platform APIs such as `StyleSheet`, `Alert`, `Application`, `Appearance`, `Clipboard`, `Dimensions` and `Keyboard`, and the hooks `useColorScheme()`, `useWindowDimensions()`, `useKeyboard()` and `useWindow()`.

```js
const { useState } = require('react')
const { render, Window, View, Text, Pressable } = require('bark')

function App() {
  const [count, setCount] = useState(0)

  return (
    <View style={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Pressable onPress={() => setCount(count + 1)}>
        <Text>Presses: {count}</Text>
      </Pressable>
    </View>
  )
}

const window = new Window(400, 300)

render(<App />, window, { module })

window.show()
```

Modules can be written in JavaScript or TypeScript, with or without JSX: `.js`, `.jsx`, `.ts`, `.tsx`, and the `.cjs`, `.mjs`, `.cts` and `.mts` forms. As each module is bundled, types are stripped and JSX is lowered to calls to `react/jsx-runtime`, so a module that uses JSX imports nothing for it. `process.env.NODE_ENV` is also replaced with the mode of the command, as React reads it: `development` for `bark dev`, `test` for `bark test` and `production` otherwise. A module can leave out its extension when it is required, such as `require('./app')` for `app.jsx`. Types are stripped, not checked, so run `tsc` for that.

Passing `module` to `render()` lets a development build refresh the tree in place when the module changes. The hooks for refreshing modules by hand are exported from `bark/hot`, and do nothing outside a development build.

### Configuration

An app is configured in `bark.config.js`, which exports either an object or a function that returns one. It's a CommonJS or an ES module, as `package.json` makes `.js` files. The function is called with what the app is built for, so that options can differ between platforms and devices. The type of the config, which lists the modes and the options, is exported from `bark/config`:

```js
/** @type {import('bark/config').Config} */
module.exports = ({ hosts }) => ({
  name: 'My App',
  identifier: 'com.example.myapp',
  build: hosts.includes('ios-arm64') ? { provisioningProfile: 'App.mobileprovision' } : {}
})
```

The function is called with:

| Field      | Description                                                                                                      |
| :--------- | :--------------------------------------------------------------------------------------------------------------- |
| `platform` | The platform, such as `darwin`, `ios` or `android`.                                                              |
| `device`   | The device from <https://github.com/holepunchto/bare-device>, or `null` when building, as a build has no device. |
| `hosts`    | The hosts being built for, such as `['ios-arm64']`.                                                              |
| `mode`     | The command the app is configured for: `dev`, `run`, `build` or `test`. `bark doctor` loads it as `dev`.         |

The options are:

| Option       | Default                  | Description                                                                                |
| :----------- | :----------------------- | :----------------------------------------------------------------------------------------- |
| `name`       | `name` of `package.json` | The name of the app.                                                                       |
| `identifier` | None, so it must be set  | The unique identifier of the app.                                                          |
| `entry`      | `main` of `package.json` | The entry point of the app, relative to `bark.config.js`.                                  |
| `runtime`    | `bare-native/runtime`    | The runtime to build the app with.                                                         |
| `watch`      | `[]`                     | More files for `bark dev` to watch, such as the input of a compiler.                       |
| `transforms` | `[]`                     | More functions to pass the bundle of the app through, after JSX is lowered.                |
| `assets`     | `{}`                     | The asset maps to write, as described below.                                               |
| `constants`  | `{}`                     | Values to build into the app, which it imports from `bark/constants`, keyed by name.       |
| `build`      | `{}`                     | More options for <https://github.com/holepunchto/bare-build>, such as its signing options. |

A transform is called as `transform(bundle, { hosts })` with a bundle from <https://github.com/holepunchto/bare-bundle>, and returns the bundle to use in its place, or a promise for it, as the `transforms` of `bare-build`. Every command passes the bundle of the app through the transforms. `bark build` then compresses it with <https://github.com/holepunchto/bare-bundle-compress>.

`bark build` also leaves out the parts of Bark that the app does not name, such as the web view and its addon in an app that has neither `WebView` nor `<web-view>` in its modules. Import a part to keep it where its name is only put together as the app runs, or where a later update of the JavaScript of the app may use it.

The values of `constants` are built into the app, which imports them from `bark/constants`, each by its name or all of them together. Each is a JSON value. The config is loaded in Node.js, so it can take them from the environment of the command. This builds the app for a channel, which defaults to `nightly`, such as with `APP_CHANNEL=production bark build`:

```js
const channel = process.env.APP_CHANNEL || 'nightly'

module.exports = {
  name: 'My App',
  identifier: 'com.example.myapp',
  constants: { channel }
}
```

```js
import { channel } from 'bark/constants'

if (channel === 'nightly') showNightlyBanner()
```

Outside of Bark, such as in Node.js, `bark/constants` exports nothing.

The app can also import its own name, identifier and version from `bark/manifest`. The version is `build.version` of the config, or else `version` of `package.json`, as `bare-build` writes into the metadata of the platform, but with any prerelease tag kept:

```js
import { version } from 'bark/manifest'

console.log(`Running version ${version}`)
```

Outside of Bark, `bark/manifest` exports nothing as well.

### Assets

A module refers to a file that the app needs, such as an image, with `import.meta.asset()`, or `require.asset()` in CommonJS, which bundles the file along with the app. `import.meta.asset()` returns a `file:` URL, and `require.asset()` a path, either of which an `<image>` takes as its `source`:

```jsx
const icon = import.meta.asset('./icon.png')

const element = <image source={icon} />
```

An app with many such files can have Bark write the modules that refer to them, as asset maps. Each is a module keyed by its path in `assets`, mapping each name it exports to a file, or to a pattern with one `*` in its file name. A pattern exports an object with a key for each file that it matches, which is the part of the file name that `*` matched:

```js
module.exports = {
  name: 'My App',
  identifier: 'com.example.myapp',
  assets: {
    'src/assets.js': {
      icons: 'assets/icons/*.png',
      background: 'assets/background.png'
    }
  }
}
```

```js
// Written by Bark from the assets of bark.config.js.

export const icons = {
  'arrow-left': import.meta.asset('../assets/icons/arrow-left.png'),
  'arrow-right': import.meta.asset('../assets/icons/arrow-right.png')
}

export const background = import.meta.asset('../assets/background.png')
```

The maps are written by `bark dev`, `bark run`, `bark build` and `bark test` before they build the app, and `bark dev` writes them again as files are added and removed, which refreshes the app. Each is written as an ES module or as CommonJS, as `package.json` makes its extension, along with declarations that list its keys, such as `src/assets.d.ts`. Keep the maps in version control, so that the declarations are there for `tsc` and editors, and leave them out of formatters, as Bark writes them again whenever they differ.

### API

Each command is also exported from `bark/commands/<command>`, such as for other tools to build on. A command takes the options of its flags, prints nothing, and yields what it does as events, which the `bark` command line prints:

```js
const run = require('bark/commands/run')

const controller = new AbortController()

for await (const event of run({ platform: 'ios', signal: controller.signal })) {
  if (event.type === 'stdout') console.log(event.line)
}
```

The events of each command are typed in its declarations. Errors are thrown from the iteration. `dev` and `run` run until the app exits or the `signal` they're given is aborted, which closes the app. `test` is the exception to printing nothing, as the TAP output of the tests goes to the output of this process.

`resolve(base, context)` from `bark/config` resolves the `bark.config.js` in `base` for `context`, with its defaults filled in:

```js
const { resolve } = require('bark/config')

const { name, identifier } = await resolve(process.cwd(), {
  platform: 'ios',
  device: null,
  mode: 'build'
})
```

### Commands

`bark dev`, `bark run` and `bark test` launch the app with the arguments that follow `--`. The app reads them from `Bare.argv`, where they follow the path of the executable in `Bare.argv[0]`:

```console
bark dev -- --verbose
```

On macOS, `bark test` also launches the app with `-ApplePersistenceIgnoreState YES`, ahead of the arguments.

#### `bark create`

Create a new app in a directory that is empty or does not exist yet.

```console
bark create <dir> [--name <name>] [--identifier <id>]
```

#### `bark dev`

Build a development version of the app, run it on a device, and refresh it as its files change. Failures are printed as they happen, and shown in the app in an overlay. Press Ctrl+C to close the app and stop.

```console
bark dev [--platform <name>] [--device|-d <name>] [--port <port>] [-- <arg>...]
```

The app connects to React DevTools whenever it is running, so it can be started before or after the app:

```console
npx react-devtools
```

On Android, the ports for refreshing the app and for React DevTools are forwarded to the device.

#### `bark run`

Build the app as it ships, run it on a device, and print what it prints until it exits or Ctrl+C is pressed.

```console
bark run [--platform <name>] [--device|-d <name>] [-- <arg>...]
```

#### `bark build`

Build the app for distribution, into `out` unless told otherwise. Hosts of the same platform are built together, such as both macOS hosts into one app, and each platform is configured on its own and built into a directory of its own, such as `out/darwin`.

```console
bark build [--host <host>]... [--out|-o <dir>] [--package]
```

#### `bark test`

Build the tests of the app into an app, run them on a device, and report the outcome. The tests are read from `test` with any of the extensions above, such as `test.js` or `test.tsx`, unless told otherwise.

```console
bark test [entry] [--platform <name>] [--device|-d <name>] [-- <arg>...]
```

Tests are written with the helpers from `bark/test`, which ordinary apps leave out:

```js
const { createElement: h, useState } = require('react')
const { Pressable, Text } = require('bark')
const { test, mount, pointer, screen } = require('bark/test')

function Counter() {
  const [count, setCount] = useState(0)

  return h(Pressable, { onPress: () => setCount(count + 1) }, h(Text, null, `Count: ${count}`))
}

test('pressing the counter counts', async (t) => {
  await mount(t, h(Counter))

  await pointer(t).tap(screen.getByText('Count: 0'))

  t.ok(await screen.findByText('Count: 1'))
})
```

| Helper                          | Description                                                                                                         |
| :------------------------------ | :------------------------------------------------------------------------------------------------------------------ |
| `test(name[, opts], fn)`        | Declare a test, as `test()` of <https://github.com/holepunchto/bare-tap>.                                           |
| `mount(t, element)`             | Render `element` into the window the tests share, and unmount it once the test has ended. Resolves with the window. |
| `update(element)`               | Render `element` in place of what was mounted last.                                                                 |
| `afterAnimationFrame()`         | Resolve once the window has drawn its next frame.                                                                   |
| `pointer(t)`                    | Create a pointer that presses nodes with `down()`, `move()`, `up()` and `tap()`, at points in layout units.         |
| `screen`                        | The queries for what is mounted.                                                                                    |
| `within(node)`                  | The queries for the nodes inside `node`.                                                                            |
| `waitFor(fn[, opts])`           | Call `fn` until it stops throwing, and resolve with what it returns.                                                |
| `waitForElementToBeRemoved(fn)` | Wait until `fn` returns `null` or an empty array, such as `() => screen.queryByText('Done')`.                       |

The queries follow React Native Testing Library and find nodes by what they show:

| Query               | Finds                                                    |
| :------------------ | :------------------------------------------------------- |
| `ByText`            | A `Text` by its text, including that of its nested text. |
| `ByPlaceholderText` | A `TextInput` by its placeholder.                        |
| `ByDisplayValue`    | A `TextInput` by its value.                              |

Each comes in six forms, such as `getByText()`, which throws unless exactly one node matches, `queryByText()`, which returns `null` if none does, and `findByText()`, which waits for a match for up to a second. `getAllByText()`, `queryAllByText()` and `findAllByText()` return every match. A query takes a string to match exactly, or a regular expression, and `{ exact: false }` matches part of a string, ignoring case.

Unlike in React Native Testing Library, `waitForElementToBeRemoved()` resolves at once if the element is already gone, as a press only resolves once a frame has passed, by which time what it changed has usually been committed.

#### `bark devices`

List the devices apps can run on, such as this machine, iOS simulators, paired iPhones and iPads, and Android devices and emulators.

```console
bark devices [--platform <name>] [--json]
```

The commands that run the app take `--device` as either the name or the ID of a device, as listed here. Devices that share a name, such as two phones of the same model, are told apart by their IDs, such as the serial numbers that `adb devices` lists for Android.

#### `bark doctor`

Check what the app and this machine are missing, such as the tools that reach each kind of device, or a second copy of `react` or `bare-native`.

```console
bark doctor
```

#### `bark clean`

Remove what Bark has written, as listed in [Generated files](#generated-files). What `bark build --out` built elsewhere is left alone.

```console
bark clean
```

### Running on an iPhone or iPad

An iPhone or iPad only runs signed apps, so builds for one are signed with the `Apple Development` identity of this machine unless `build.sign` is `false`. Set the other signing options of <https://github.com/holepunchto/bare-build> in `bark.config.js`, such as a provisioning profile that covers the identifier of the app.

A development build reaches this machine over the local network, so the device must be on the same network. Two things can stop it from connecting:

- The macOS firewall, which must allow incoming connections to the `node` that runs `bark`. Allow it when macOS asks, or add it under Firewall Options in System Settings.
- The local network permission of iOS, which the app asks for the first time it connects. The app connects as soon as it is allowed.

### Generated files

Bark writes these to the directory of the app, which should be left out of version control:

| Path          | Contents                                                    |
| :------------ | :---------------------------------------------------------- |
| `out`         | What `bark build` builds, in a directory for each platform. |
| `.cache/bark` | What `bark dev`, `bark run` and `bark test` build to run.   |

## Credits

The `bark` package name on npm was kindly donated by [Ian Jorgensen](https://github.com/ianjorgensen).

## License

Apache-2.0
