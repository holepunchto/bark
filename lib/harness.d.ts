import { ReactNode } from 'react'
import { Node, Window } from 'bare-native'
import tap = require('bare-tap')
import {
  type MatchOptions,
  type Matcher,
  type Queries,
  type WaitForOptions,
  waitFor,
  waitForElementToBeRemoved,
  within
} from 'bare-native-query'

/** Declare a test, as `test()` of `bare-tap`. */
export declare const test: typeof tap.test

/**
 * Render `element` into the window the tests share, and unmount it once `t` has ended. The window
 * is created and shown by the first mount. Resolves with the window once the content is on screen.
 */
export declare function mount(t: tap.Test, element: ReactNode): Promise<Window>

/** Render `element` in place of what was mounted last. Resolves once React has committed it. */
export declare function update(element: ReactNode): Promise<void>

/** Resolve once the shared window has drawn its next frame. */
export declare function afterAnimationFrame(): Promise<number>

/**
 * A simulated pointer that presses nodes at points in the units the tree is laid out in. A point
 * defaults to the middle of the node.
 */
interface TestPointer {
  /** Press at `x`, `y` in `node`. Resolves once the press has been delivered. */
  down(node: Node.Any, x?: number, y?: number): Promise<void>
  /** Move the pressed pointer to `x`, `y` in `node`. */
  move(node: Node.Any, x?: number, y?: number): Promise<void>
  /** Release the pointer where it is. */
  up(): Promise<void>
  /** Press and release at `x`, `y` in `node`. */
  tap(node: Node.Any, x?: number, y?: number): Promise<void>
}

/** Create a pointer that is released once `t` has ended. */
export declare function pointer(t: tap.Test): TestPointer

/** The queries for what is mounted in the window the tests share. */
export declare const screen: Queries

export { waitFor, waitForElementToBeRemoved, within }

export type { MatchOptions, Matcher, Queries, TestPointer, WaitForOptions }
