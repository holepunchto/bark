interface DoctorOptions {
  /** The directory of the app, which holds `bark.config.js`. Defaults to the current directory. */
  base?: string
}

/** A check of the project, with a `platform` of `null`, or of a platform. */
interface CheckEvent {
  type: 'check'
  platform: string | null
  status: 'ok' | 'warn' | 'fail'
  message: string
}

/** Check what the app and this machine are missing, as `bark doctor` does. */
declare function doctor(opts?: DoctorOptions): AsyncIterable<CheckEvent>

declare namespace doctor {
  export { type DoctorOptions, type CheckEvent }
}

export = doctor
