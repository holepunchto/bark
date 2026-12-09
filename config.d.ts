import { type BuildOptions, type Host, type Transform } from 'bare-build'
import { type AppDevice } from 'bare-device'

/**
 * The command that `bark.config.js` is loaded for:
 *
 * - `build`: `bark build`.
 * - `dev`: `bark dev`, as well as `bark doctor`.
 * - `run`: `bark run`.
 * - `test`: `bark test`.
 */
type Mode = 'build' | 'dev' | 'run' | 'test'

/** What the app is configured for. */
interface Context {
  /** The platform, such as `darwin`, `ios` or `android`. */
  platform: string
  /** The device to run on, or `null` when building, as a build has no device. */
  device: AppDevice | null
  /** The hosts being built for, such as `['ios-arm64']`. */
  hosts: Host[]
  mode: Mode
}

interface ConfigOptions {
  /** The name of the app. Defaults to `name` of `package.json`. */
  name?: string
  /** The unique identifier of the app, such as `com.example.app`. */
  identifier: string
  /** The entry point of the app, relative to `bark.config.js`. Defaults to `main` of `package.json`. */
  entry?: string
  /** The runtime to build the app with. Defaults to `bare-native/runtime`. */
  runtime?: string
  /** More files for `bark dev` to watch, such as the input of a compiler. */
  watch?: string[]
  /** More functions to pass the bundle of the app through, after JSX is lowered. */
  transforms?: Transform[]
  /**
   * The asset maps to write, each a `.js`, `.mjs` or `.cjs` module keyed by its path, mapping the
   * names it exports to a file, or to a pattern with one `*` in its file name.
   */
  assets?: Record<string, Record<string, string>>
  /** Values to build into the app, which it imports from `bark/constants`, keyed by name. */
  constants?: Record<string, unknown>
  /** More options for `bare-build`, such as its signing options. */
  build?: Partial<BuildOptions>
}

/**
 * What `bark.config.js` exports: the options, or a function that returns them, or a promise of
 * them, for what the app is configured for. Annotate it as
 * `@type {import('bark/config').Config}`.
 */
type Config = ConfigOptions | ((context: Context) => ConfigOptions | Promise<ConfigOptions>)

/** The options of the app, with their defaults filled in. */
interface ResolvedConfig extends Required<ConfigOptions> {
  /** The absolute path of the entry point of the app. */
  entry: string
  /** The asset maps, with every path made absolute. */
  assets: Record<string, Record<string, string>>
}

/** Resolve the options that the `bark.config.js` in `base` sets for `context`. */
export function resolve(base: string, context: Context): Promise<ResolvedConfig>

export { type Mode, type Context, type ConfigOptions, type Config, type ResolvedConfig }
