/**
 * The details of the app that Bark builds into it, from `bark.config.js` and `package.json`, as
 * written into the manifest of the platform.
 */
declare const manifest: {
  /** The name of the app. */
  readonly name: string

  /** The identifier of the app, as the config sets it for the platform. */
  readonly identifier: string

  /** The version of the app: `build.version` of the config, or else `version` of `package.json`. */
  readonly version: string
}

export = manifest
