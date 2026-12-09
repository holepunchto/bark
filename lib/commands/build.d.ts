import { type Host } from 'bare-build'

interface BuildOptions {
  /** The directory of the app, which holds `bark.config.js`. Defaults to the current directory. */
  base?: string
  /** The hosts to build for. Defaults to this machine. */
  hosts?: Host[]
  /** The output directory, relative to `base`. Defaults to `'out'`. */
  out?: string
  /** Whether to package the app for distribution. */
  package?: boolean
}

/** The app is being built for the `hosts` of `platform` into `out`. */
interface BuildPlatformEvent {
  type: 'build'
  platform: string
  hosts: Host[]
  /** The absolute path of the output directory. */
  out: string
}

/** The build made an app, a package or an executable at `path`. */
interface BuiltEvent {
  type: 'built'
  kind: 'app' | 'package' | 'executable'
  /** The absolute path of what was built. */
  path: string
}

/**
 * Build the app for distribution, as `bark build` does. Hosts of the same platform are built
 * together, and each platform is configured on its own.
 */
declare function build(opts?: BuildOptions): AsyncIterable<BuildPlatformEvent | BuiltEvent>

declare namespace build {
  export { type BuildOptions, type BuildPlatformEvent, type BuiltEvent }
}

export = build
