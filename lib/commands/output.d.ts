/** The app printed `line` to its standard output. */
interface StdoutEvent {
  type: 'stdout'
  line: string
}

/** The app printed `line` to its standard error. */
interface StderrEvent {
  type: 'stderr'
  line: string
}

export { type StdoutEvent, type StderrEvent }
