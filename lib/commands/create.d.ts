interface CreateOptions {
  /** The directory to create the app in, which must be empty or not exist yet. */
  dir: string
  /** The name of the app. Defaults to the name of the directory. */
  name?: string
  /** The unique identifier of the app. Defaults to one under `com.example`. */
  identifier?: string
}

/** The app `name` was created in `base`. */
interface CreateEvent {
  type: 'create'
  name: string
  /** The absolute path of the app. */
  base: string
}

/** The app was given the placeholder `identifier`, which should be changed before it ships. */
interface IdentifierEvent {
  type: 'identifier'
  identifier: string
}

/** Create a new app, as `bark create` does. */
declare function create(opts: CreateOptions): AsyncIterable<CreateEvent | IdentifierEvent>

declare namespace create {
  export { type CreateOptions, type CreateEvent, type IdentifierEvent }
}

export = create
