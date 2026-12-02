# Bark example

A small todo list that shows the APIs of `bark`: components, styles, the color scheme of the system, and tests that press the app like a user would.

| File             | What it shows                                                                         |
| :--------------- | :------------------------------------------------------------------------------------ |
| `app.jsx`        | The app, written in JSX with `View`, `Text`, `TextInput`, `Pressable` and `FlatList`. |
| `index.jsx`      | Rendering the app into a `Window`.                                                    |
| `test.jsx`       | Tests that mount the app and press it with the helpers of `bark/test`.                |
| `bark.config.js` | The name and identifier of the app, and how it is signed for iOS.                     |

## Running it

The example is a workspace of `bark`, so installing the dependencies of `bark` installs those of the example too:

```console
npm install
cd example
```

Run the app on this machine, and refresh it as you edit `app.jsx`:

```console
npx bark dev
```

Run the tests:

```console
npx bark test
```

Both take `--platform` and `--device` to run somewhere else, such as `--platform ios` for a simulator. Running on an iPhone or iPad takes a provisioning profile at `App.mobileprovision` that covers the identifier in `bark.config.js`.
