import { type AbortSignal } from 'bare-abort-controller'
import { type StdoutEvent, type StderrEvent } from './output'

interface RunOptions {
  /** The directory of the app, which holds `bark.config.js`. Defaults to the current directory. */
  base?: string
  /** The platform to run on. Defaults to the current platform. */
  platform?: string
  /** The name or ID of the device to run on. */
  device?: string
  /** The arguments to launch the app with. */
  args?: string[]
  /** Closes the app once aborted, which ends what is yielded. */
  signal?: AbortSignal
}

/** The app is being built into `out`. */
interface BuildEvent {
  type: 'build'
  out: string
}

/** The app was launched on `device`. */
interface LaunchEvent {
  type: 'launch'
  device: string
}

/**
 * The app exited by itself. Not every platform reports how, so `code` and `signal` can both be
 * `null`. It's not yielded when `signal` closed the app.
 */
interface ExitEvent {
  type: 'exit'
  code: number | null
  signal: string | null
}

type RunEvent = BuildEvent | LaunchEvent | StdoutEvent | StderrEvent | ExitEvent

/**
 * Build the app as it ships and run it on a device, as `bark run` does, until it exits or `signal`
 * is aborted.
 */
declare function run(opts?: RunOptions): AsyncIterable<RunEvent>

declare namespace run {
  export {
    type RunOptions,
    type RunEvent,
    type BuildEvent,
    type LaunchEvent,
    type ExitEvent,
    type StdoutEvent,
    type StderrEvent
  }
}

export = run
