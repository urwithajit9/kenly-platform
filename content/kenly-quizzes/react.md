<!-- Kenly seed quiz: React. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] react-b01
What is JSX in a React project?
- [x] A syntax extension that compiles to JavaScript function calls that create React elements
- [ ] A templating language that the browser parses natively
- [ ] A separate file format for CSS-in-JS styles
- [ ] A runtime that converts HTML strings into DOM nodes
> Explanation: JSX is compiled by tools like Babel or TypeScript into calls such as `jsx()` or `React.createElement()`.
> Topics: react, jsx

## [Beginner] react-b02
Why must React component names start with a capital letter, as in `<UserCard />`?
- [x] JSX treats lowercase tags as built-in HTML elements and capitalized tags as components
- [ ] Lowercase function names are reserved by JavaScript
- [ ] React throws an error at import time for lowercase exports
- [ ] Capitalized names enable automatic memoization
> Explanation: JSX uses capitalization to distinguish custom components from DOM elements like `<div>`.
> Topics: react, components, jsx

## [Beginner] react-b03
Inside a child component, how should you treat the props it receives?
- [x] As read-only values that the child must not modify
- [ ] As local variables that can be mutated to update the parent
- [ ] As state that the child owns after the first render
- [ ] As values that only exist during the first render
> Explanation: Props are read-only, and a component should never modify its own props.
> Topics: react, props

## [Beginner] react-b04
What does `useState(0)` return?
- [x] An array with the current state value and a function to update it
- [ ] The number 0 wrapped in a ref object
- [ ] An object with `get` and `set` methods
- [ ] A promise that resolves to the state value
> Explanation: `useState` returns a pair: the current state and a setter function.
> Topics: react, state, hooks

## [Beginner] react-b05
Which attribute do you use in JSX to set an element's CSS class?
- [x] `className`
- [ ] `class`
- [ ] `cssClass`
- [ ] `styleName`
> Explanation: JSX uses `className` because `class` is a reserved word in JavaScript.
> Topics: react, jsx

## [Beginner] react-b06
When rendering a list with `items.map(...)`, which prop should each item element receive so React can identify it between renders?
- [x] `key`
- [ ] `id`
- [ ] `index`
- [ ] `ref`
> Explanation: A stable, unique `key` lets React match list items across renders.
> Topics: react, keys, lists

## [Beginner] react-b07
How can a component return two sibling elements without adding an extra DOM wrapper?
- [x] Wrap them in a Fragment, for example `<>...</>`
- [ ] Return them separated by a comma
- [ ] Wrap them in a `<span>` with `display: none`
- [ ] Return them as two separate `return` statements
> Explanation: Fragments group children without adding a node to the DOM.
> Topics: react, jsx, fragments

## [Beginner] react-b08
Which is the correct way to attach a click handler named `handleClick` to a button?
- [x] `<button onClick={handleClick}>`
- [ ] `<button onClick={handleClick()}>`
- [ ] `<button onclick="handleClick">`
- [ ] `<button click={handleClick}>`
> Explanation: You pass the function itself; calling it would run it during render instead of on click.
> Topics: react, events

## [Beginner] react-b09
How do you embed a JavaScript expression such as a variable inside JSX?
- [x] Wrap it in curly braces, like `{name}`
- [ ] Wrap it in double curly braces, like `{{name}}` in all cases
- [ ] Prefix it with a dollar sign, like `$name`
- [ ] Wrap it in backticks, like `` `name` ``
> Explanation: Curly braces open a JavaScript expression inside JSX markup.
> Topics: react, jsx

## [Beginner] react-b10
What naming convention identifies a function as a React Hook?
- [x] Its name starts with `use`, like `useWindowSize`
- [ ] Its name ends with `Hook`, like `windowSizeHook`
- [ ] It is exported as a default export
- [ ] Its name starts with `on`, like `onWindowSize`
> Explanation: Hooks are functions whose names start with `use`, which lets React and linters apply the Rules of Hooks.
> Topics: react, hooks

## [Beginner] react-b11
How does a component access content passed between its opening and closing tags, as in `<Card><p>Hi</p></Card>`?
- [x] Through the `children` prop
- [ ] Through `this.content`
- [ ] Through the `slot` prop
- [ ] Through `useChildren()`
> Explanation: Nested JSX is passed to the component as `props.children`.
> Topics: react, props, children

## [Beginner] react-b12
Which is a valid inline style in JSX?
- [x] `style={{ backgroundColor: 'red' }}`
- [ ] `style="background-color: red"`
- [ ] `style={'background-color': red}`
- [ ] `style=[backgroundColor: 'red']`
> Explanation: The `style` prop takes an object with camelCased CSS property names.
> Topics: react, jsx, styling

## [Expert] react-e01
Which of these breaks the Rules of Hooks?
- [x] Calling `useState` inside an `if` block
- [ ] Calling `useState` twice at the top level of a component
- [ ] Calling a custom hook from another custom hook
- [ ] Calling `useEffect` after `useState` at the top level
> Explanation: Hooks must be called unconditionally at the top level so React can rely on a consistent call order.
> Topics: react, hooks, rules-of-hooks

## [Expert] react-e02
Outside of StrictMode development checks, when does an effect with an empty dependency array (`useEffect(fn, [])`) run?
- [x] Once after the component first mounts, with its cleanup running on unmount
- [ ] After every render
- [ ] Before the first render, synchronously
- [ ] Never, because there are no dependencies
> Explanation: An empty dependency array means the effect has no reactive dependencies, so it runs after mount and cleans up on unmount.
> Topics: react, useeffect, dependencies

## [Expert] react-e03
When does React run the cleanup function returned from a `useEffect`?
- [x] Before re-running the effect with changed dependencies, and when the component unmounts
- [ ] Only when the whole app is unmounted
- [ ] Immediately after the effect body finishes
- [ ] Only when an error is thrown in the component
> Explanation: React runs cleanup with the old values before each re-run of the effect and once more on unmount.
> Topics: react, useeffect, cleanup

## [Expert] react-e04
What makes an `<input>` a controlled component in React?
- [x] Its `value` comes from state and an `onChange` handler updates that state
- [ ] It has a `ref` attached to it
- [ ] It uses `defaultValue` instead of `value`
- [ ] It is wrapped in a `<form>` element
> Explanation: A controlled input's value is driven by React state that is updated via `onChange`.
> Topics: react, forms, controlled-inputs

## [Expert] react-e05
With `count` initially 0, a click handler calls `setCount(c => c + 1)` three times. What is `count` after the re-render?
- [x] 3
- [ ] 1
- [ ] 0
- [ ] It throws an error for too many updates
> Explanation: Updater functions are queued and each receives the previous pending state, so the result is 3.
> Topics: react, state

## [Expert] react-e06
What does `useContext(ThemeContext)` return when no matching provider exists above the component?
- [x] The default value passed to `createContext`
- [ ] `undefined` in every case
- [ ] It throws an error
- [ ] The value from the most recently rendered provider anywhere in the app
> Explanation: Without a provider above it, `useContext` returns the default value given to `createContext`.
> Topics: react, context

## [Expert] react-e07
Why can using array index as `key` cause bugs when list items are reordered or inserted?
- [x] State and DOM of items can be attached to the wrong item because keys follow positions, not data
- [ ] React throws a warning and refuses to render the list
- [ ] Index keys disable re-rendering of the list entirely
- [ ] Index keys are converted to strings, which breaks sorting
> Explanation: When keys follow positions, React reuses component state for whichever item now sits at that position.
> Topics: react, keys, lists

## [Expert] react-e08
What happens when you change `myRef.current` from `useRef`?
- [x] The value updates but no re-render is triggered
- [ ] The component re-renders immediately
- [ ] React throws because refs are read-only
- [ ] The change is discarded at the next render
> Explanation: Refs are mutable containers whose changes do not trigger re-renders.
> Topics: react, refs

## [Expert] react-e09
What is the difference between `useMemo` and `useCallback`?
- [x] `useMemo` caches the result of calling a function, while `useCallback` caches the function itself
- [ ] `useMemo` is for objects and `useCallback` is for arrays
- [ ] `useCallback` runs its function after paint, while `useMemo` runs it before render
- [ ] `useMemo` persists across unmounts, while `useCallback` does not
> Explanation: `useCallback(fn, deps)` is equivalent to `useMemo(() => fn, deps)`.
> Topics: react, memoization

## [Expert] react-e10
A `React.memo` child still re-renders whenever its parent renders. The parent passes `onSave={() => save(id)}`. Why?
- [x] A new function is created on every parent render, so the shallow props comparison fails
- [ ] `memo` only works with class components
- [ ] `memo` ignores props that are functions
- [ ] `memo` only skips renders in production builds
> Explanation: `memo` compares props with `Object.is`, and a new inline function is never equal to the previous one.
> Topics: react, memoization, memo

## [Expert] react-e11
What must the function passed to `React.lazy` return?
- [x] A promise that resolves to a module whose default export is a component
- [ ] A component synchronously
- [ ] A string path to the component file
- [ ] A promise resolving to JSX
> Explanation: `lazy` expects a loader returning a promise for a module with a default-exported component.
> Topics: react, lazy, suspense

## [Expert] react-e12
With `count = 0`, what does `{count && <Badge />}` render?
- [x] The text `0`
- [ ] Nothing
- [ ] `<Badge />`
- [ ] The text `false`
> Explanation: `&&` returns the falsy left operand `0`, and React renders numbers including zero.
> Topics: react, jsx, conditional-rendering

## [Expert] react-e13
In development with `<StrictMode>`, why might you see an effect's setup run, then its cleanup, then setup again on mount?
- [x] StrictMode deliberately runs an extra setup and cleanup cycle to reveal missing cleanup logic
- [ ] The component is mounted twice in the DOM
- [ ] A bug in the dependency array causes a re-run
- [ ] StrictMode does the same in production builds
> Explanation: StrictMode stress-tests effects in development only by running an extra setup and cleanup cycle.
> Topics: react, strictmode, useeffect

## [Expert] react-e14
Two sibling components need to share and update the same piece of state. What is the idiomatic React approach?
- [x] Lift the state up to their closest common parent and pass it down via props
- [ ] Have each sibling read the other's state through a ref
- [ ] Store the value in a module-level variable
- [ ] Duplicate the state in both siblings and sync them in effects
> Explanation: Lifting state up gives both siblings a single source of truth.
> Topics: react, state, props

## [Expert] react-e15
What does `useTransition` let you do?
- [x] Mark a state update as non-urgent so urgent updates like typing stay responsive, with an `isPending` flag
- [ ] Animate elements between two CSS states
- [ ] Delay an update by a fixed number of milliseconds
- [ ] Run a state update in a web worker
> Explanation: `useTransition` returns `[isPending, startTransition]` to mark updates as interruptible transitions.
> Topics: react, concurrent, usetransition

## [Master] react-m01
Since React 18, what happens to multiple state updates made inside a `setTimeout` callback?
- [x] They are automatically batched into a single re-render
- [ ] Each update causes its own synchronous re-render
- [ ] They are discarded unless wrapped in `flushSync`
- [ ] They are batched only in StrictMode
> Explanation: React 18 introduced automatic batching for updates in timeouts, promises and native event handlers.
> Topics: react, batching, state

## [Master] react-m02
A component runs `useEffect(() => { const id = setInterval(() => setCount(count + 1), 1000); return () => clearInterval(id); }, [])`. The count stops at 1. Why?
- [x] The interval callback closes over the initial `count`, so it keeps setting 0 + 1; use `setCount(c => c + 1)`
- [ ] `setInterval` is not allowed inside effects
- [ ] The cleanup clears the interval after the first tick
- [ ] State setters cannot be called from timers
> Explanation: With an empty dependency array the callback captures a stale `count`, which an updater function avoids.
> Topics: react, useeffect, stale-closure

## [Master] react-m03
A handler mutates a state object with `user.name = 'Ana'` and then calls `setUser(user)`. The UI does not update. Why?
- [x] React compares the new and old state with `Object.is`, and the same object reference bails out of re-rendering
- [ ] Object state must be updated with `forceUpdate`
- [ ] `setUser` only accepts primitive values
- [ ] Mutations are applied only after the next effect runs
> Explanation: Passing the same reference means `Object.is` sees no change, so React may skip the render.
> Topics: react, state, immutability

## [Master] react-m04
What happens when you change the `key` prop on a component, as in `<Profile key={userId} />`?
- [x] React unmounts the old instance and mounts a new one, resetting its state
- [ ] React keeps the state but re-runs all effects
- [ ] Nothing, because `key` only matters in arrays
- [ ] React throws a duplicate key warning
> Explanation: A different key tells React it is a different component instance, so state is recreated from scratch.
> Topics: react, keys, state

## [Master] react-m05
When does `useLayoutEffect` run compared with `useEffect`?
- [x] Synchronously after DOM mutations and before the browser paints, while `useEffect` usually runs after paint
- [ ] Before the component renders, while `useEffect` runs after
- [ ] Only on the server, while `useEffect` runs only on the client
- [ ] At the same time, but with higher priority for state updates
> Explanation: `useLayoutEffect` blocks painting so you can measure layout and update before the user sees the screen.
> Topics: react, uselayouteffect, useeffect

## [Master] react-m06
An effect lists `options` as a dependency, where `const options = { roomId }` is created in the component body. The effect re-runs on every render. Why?
- [x] A new object is created each render, so the dependency is never `Object.is` equal to the previous one
- [ ] Objects are not allowed in dependency arrays
- [ ] React deep-compares objects and `roomId` changes on every render
- [ ] Effects with object dependencies always run twice
> Explanation: Dependencies are compared with `Object.is`, so a freshly created object counts as a change every time.
> Topics: react, useeffect, dependencies

## [Master] react-m07
With `const [state, formAction, isPending] = useActionState(updateName, null)`, what does `updateName` receive as its first argument when the form is submitted?
- [x] The previous state (initially `null`)
- [ ] The `FormData` of the submitted form
- [ ] The submit event
- [ ] The `isPending` flag
> Explanation: The action passed to `useActionState` receives the previous state first and the form data second.
> Topics: react, react-19, useactionstate

## [Master] react-m08
What is special about the React 19 `use` API compared with other hooks?
- [x] It can be called inside conditionals and loops
- [ ] It can only be called in class components
- [ ] It can only read context, not promises
- [ ] It runs only during server rendering
> Explanation: Unlike hooks such as `useState`, `use` may be called conditionally, though still only inside components or hooks.
> Topics: react, react-19, use

## [Master] react-m09
What does a `'use client'` directive at the top of a file mean in a React Server Components setup?
- [x] It marks a boundary so this module and the modules it imports are bundled and can run on the client
- [ ] It makes the component render only on the client and never during SSR
- [ ] It marks functions in the file as callable from the client via the network
- [ ] It disables Server Components for the whole app
> Explanation: `'use client'` marks the server-client boundary in the module graph, while client components can still be prerendered to HTML.
> Topics: react, server-components, use-client

## [Master] react-m10
A Server Component passes `onClick={() => console.log('hi')}` to a Client Component and it fails. Why?
- [x] Props crossing from server to client must be serializable, and ordinary functions are not
- [ ] Client Components cannot receive any props from Server Components
- [ ] Arrow functions must be wrapped in `useCallback` first
- [ ] Event handlers are only allowed on DOM elements in Server Components
> Explanation: Only serializable values and Server Functions can be passed as props from Server to Client Components.
> Topics: react, server-components

## [Master] react-m11
A `SubmitButton` calls `useFormStatus()`, but `pending` is always false. Which is the most likely cause?
- [x] `useFormStatus` is called in the same component that renders the `<form>`, instead of a component rendered inside it
- [ ] The form uses an `action` function instead of `onSubmit`
- [ ] `useFormStatus` only works in Server Components
- [ ] The button is missing `type="submit"` and a `key` prop
> Explanation: `useFormStatus` only reports status for a parent `<form>`, not for a form rendered by the same component.
> Topics: react, react-19, forms

## [Master] react-m12
In React 19, how can a function component receive a `ref` from its parent?
- [x] Read `ref` directly as a prop, without needing `forwardRef`
- [ ] Only by wrapping the component in `forwardRef`
- [ ] Through `useImperativeHandle` alone, without any prop
- [ ] Function components cannot receive refs
> Explanation: React 19 lets function components accept `ref` as a regular prop, making `forwardRef` unnecessary for new code.
> Topics: react, react-19, refs

## [Master] react-m13
In React 19, what can a ref callback such as `ref={node => { ... }}` return?
- [x] A cleanup function that React calls when the element is removed from the DOM
- [ ] A new DOM node to replace the original
- [ ] A promise that delays mounting
- [ ] A boolean that cancels attaching the ref
> Explanation: React 19 supports returning a cleanup function from ref callbacks.
> Topics: react, react-19, refs

## [Master] react-m14
How does `const deferred = useDeferredValue(query)` behave when `query` changes?
- [x] React first re-renders with the old value, then tries a background re-render with the new value that can be interrupted
- [ ] It delays the value by a fixed timeout like a debounce
- [ ] It returns a promise that resolves with the new value
- [ ] It skips the update entirely if the user types quickly
> Explanation: `useDeferredValue` keeps showing the previous value during urgent renders and updates it in an interruptible background render.
> Topics: react, concurrent, usedeferredvalue

## [Master] react-m15
Which error will a React error boundary NOT catch?
- [x] An error thrown inside an `onClick` event handler
- [ ] An error thrown during rendering of a child component
- [ ] An error thrown in a child's lifecycle method
- [ ] An error thrown while rendering a deeply nested descendant
> Explanation: Error boundaries catch errors during rendering and lifecycle, not errors in event handlers.
> Topics: react, error-boundaries

## [Master] react-m16
Content already shown inside a `<Suspense>` boundary is replaced by the fallback when navigating to a new tab that suspends. How can you keep the old UI visible instead?
- [x] Trigger the navigation state update inside `startTransition`
- [ ] Wrap the boundary in `React.memo`
- [ ] Set `fallback={null}` on the Suspense boundary
- [ ] Move the data fetching into `useLayoutEffect`
> Explanation: During a transition React keeps already revealed content visible instead of showing the fallback again.
> Topics: react, suspense, usetransition

## [Master] react-m17
What happens to the value returned by `useOptimistic` once the async action that set it finishes?
- [x] It converges back to the actual state passed to `useOptimistic`
- [ ] It permanently replaces the actual state
- [ ] It becomes `undefined` until the next render
- [ ] It is persisted to local storage
> Explanation: The optimistic state is only shown while the action is pending, after which React shows the real state.
> Topics: react, react-19, useoptimistic

## [Master] react-m18
A `useSyncExternalStore` call causes an infinite loop error. Its `getSnapshot` is `() => ({ items: store.items })`. What is wrong?
- [x] `getSnapshot` returns a new object on every call, so React always sees a changed snapshot
- [ ] `useSyncExternalStore` cannot be used with objects
- [ ] The `subscribe` function must be declared inside the component
- [ ] `getSnapshot` must be an async function
> Explanation: `getSnapshot` must return a cached, immutable value when the store has not changed, or React keeps re-rendering.
> Topics: react, usesyncexternalstore
