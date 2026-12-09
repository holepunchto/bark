interface DevicesOptions {
  /** Only list the devices of this platform. */
  platform?: string
}

/** A device that apps can run on. */
interface DeviceEvent {
  type: 'device'
  id: string
  name: string
  /** The platform of the device, such as `darwin`, `ios` or `android`. */
  platform: string
  kind: 'local' | 'simulator' | 'emulator' | 'device'
  /** What to build for, such as `darwin-arm64`. */
  host: string
  /** Whether the device is up, so that it can be used without being started first. */
  running: boolean
}

/** List the devices apps can run on, as `bark devices` does. */
declare function devices(opts?: DevicesOptions): AsyncIterable<DeviceEvent>

declare namespace devices {
  export { type DevicesOptions, type DeviceEvent }
}

export = devices
