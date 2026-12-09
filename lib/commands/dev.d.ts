import { type AbortSignal } from 'bare-abort-controller'
import { type Report } from 'bare-refresh'
import { type StdoutEvent, type StderrEvent } from './output'

interface DevOptions {
  /** The directory of the app, which holds `bark.config.js`. Defaults to the current directory. */
  base?: string
  /** The platform to run on. Defaults to the current platform. */
  platform?: string
  /** The name or ID of the device to run on. */
  device?: string
  /** The port to serve updates on. Defaults to `9000`. */
  port?: number
  /** The arguments to launch the app with. */
  args?: string[]
  /** Closes the app and stops serving it once aborted, which ends what is yielded. */
  signal?: AbortSignal
}

/** The app is being packed for `host`. */
interface PackEvent {
  type: 'pack'
  host: string
}

/** The app is being built into `out`. */
interface BuildEvent {
  type: 'build'
  out: string
}

/** Updates are served on `port`. */
interface ServeEvent {
  type: 'serve'
  port: number
}

/** The app was launched on `device`, or, if it's `null`, is left in `out` to launch by hand. */
interface LaunchEvent {
  type: 'launch'
  device: string | null
  out: string
}

/** The app is watched for changes to `files` files. */
interface WatchEvent {
  type: 'watch'
  files: number
}

/** The app connected. */
interface ConnectEvent {
  type: 'connect'
}

/** The app was updated. */
interface UpdateEvent {
  type: 'update'
}

/**
 * Packing or serving the app failed, or the app reported a failure. `message` describes it, with
 * the paths of the files of the app.
 */
interface FailureEvent {
  type: 'failure'
  error: Error | Report
  message: string
}

type DevEvent =
  | PackEvent
  | BuildEvent
  | ServeEvent
  | LaunchEvent
  | WatchEvent
  | ConnectEvent
  | UpdateEvent
  | FailureEvent
  | StdoutEvent
  | StderrEvent

/**
 * Run a development build of the app on a device and refresh it as its files change, as
 * `bark dev` does, until `signal` is aborted.
 */
declare function dev(opts?: DevOptions): AsyncIterable<DevEvent>

declare namespace dev {
  export {
    type DevOptions,
    type DevEvent,
    type PackEvent,
    type BuildEvent,
    type ServeEvent,
    type LaunchEvent,
    type WatchEvent,
    type ConnectEvent,
    type UpdateEvent,
    type FailureEvent,
    type StdoutEvent,
    type StderrEvent
  }
}

export = dev
