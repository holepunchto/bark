interface TestOptions {
  /** The directory of the app, which holds `bark.config.js`. Defaults to the current directory. */
  base?: string
  /** The entry of the tests, relative to `base`. Defaults to `'test'`. */
  entry?: string
  /** The platform to run on. Defaults to the current platform. */
  platform?: string
  /** The name or ID of the device to run on. */
  device?: string
  /** The arguments to launch the app with. */
  args?: string[]
}

/** The outcome of the run, as its TAP output reports it. */
interface ResultEvent {
  type: 'result'
  /** Whether the run completed its plan with no failures. */
  ok: boolean
  /** The number of tests the run planned, or `null` if it never reported a plan. */
  planned: number | null
  /** The number of tests that reported a result. */
  count: number
  /** The number of tests that failed, not counting those marked as todo. */
  failed: number
}

/**
 * Run the tests of the app on a device, as `bark test` does. The TAP output of the tests goes to
 * the output of this process.
 */
declare function test(opts?: TestOptions): AsyncIterable<ResultEvent>

declare namespace test {
  export { type TestOptions, type ResultEvent }
}

export = test
