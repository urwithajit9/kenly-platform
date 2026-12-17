<!-- Kenly seed quiz: Python. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] py-b01
Which of these Python types is immutable?
- [x] tuple
- [ ] list
- [ ] dict
- [ ] set
> Explanation: a tuple cannot be changed after creation; lists, dicts and sets can.
> Topics: python, data-types

## [Beginner] py-b02
What does `len({1, 2, 2, 3})` return?
- [ ] 4
- [x] 3
- [ ] 2
- [ ] It raises a TypeError
> Explanation: a set keeps only unique elements, so the duplicate 2 is stored once.
> Topics: python, sets

## [Beginner] py-b03
What is the value of `[x * 2 for x in range(3)]`?
- [x] `[0, 2, 4]`
- [ ] `[2, 4, 6]`
- [ ] `[0, 2, 4, 6]`
- [ ] `(0, 2, 4)`
> Explanation: range(3) yields 0, 1 and 2, and square brackets build a list.
> Topics: python, comprehensions

## [Beginner] py-b04
What does `7 // 2` evaluate to in Python 3?
- [ ] 3.5
- [x] 3
- [ ] 4
- [ ] 1
> Explanation: `//` is floor division, and with two ints it returns the int 3.
> Topics: python, data-types

## [Beginner] py-b05
What is the difference between `==` and `is`?
- [x] `==` compares values, `is` checks whether both names refer to the same object
- [ ] `is` compares values, `==` checks object identity
- [ ] They are identical and interchangeable
- [ ] `is` only works with strings
> Explanation: `is` tests identity, while `==` calls `__eq__` to compare values.
> Topics: python, is-vs-equals

## [Beginner] py-b06
Given `d = {"a": 1}`, what happens when you evaluate `d["b"]`?
- [ ] It returns None
- [ ] It returns 0
- [x] It raises a KeyError
- [ ] It adds "b" with value None
> Explanation: indexing a missing key raises KeyError, whereas `d.get("b")` would return None.
> Topics: python, dicts, exceptions

## [Beginner] py-b07
Which command creates a virtual environment named `.venv` using the standard library?
- [x] `python -m venv .venv`
- [ ] `pip install venv .venv`
- [ ] `python --venv .venv`
- [ ] `pip venv create .venv`
> Explanation: the built-in venv module creates isolated environments with `python -m venv <dir>`.
> Topics: python, virtual-environments

## [Beginner] py-b08
In a `try` statement, which block always runs, whether or not an exception was raised?
- [ ] `except`
- [ ] `else`
- [x] `finally`
- [ ] `raise`
> Explanation: the finally block runs on every exit path, which makes it suitable for cleanup.
> Topics: python, exceptions

## [Beginner] py-b09
What is the main benefit of `with open("data.txt") as f:` over calling `open()` alone?
- [ ] The file is read faster
- [x] The file is closed automatically when the block exits, even on an error
- [ ] The file is opened in binary mode
- [ ] The file is locked against other processes
> Explanation: file objects are context managers whose `__exit__` closes the file.
> Topics: python, context-managers

## [Beginner] py-b10
Inside `def f(*args):`, what type is `args`?
- [ ] list
- [x] tuple
- [ ] dict
- [ ] set
> Explanation: extra positional arguments are collected into a tuple.
> Topics: python, functions, args-kwargs

## [Beginner] py-b11
What does `"python"[1:4]` return?
- [ ] `"pyt"`
- [x] `"yth"`
- [ ] `"ytho"`
- [ ] `"pyth"`
> Explanation: slicing includes index 1 and stops before index 4, giving the characters at 1, 2 and 3.
> Topics: python, data-types

## [Beginner] py-b12
What does `bool([])` return?
- [x] False
- [ ] True
- [ ] None
- [ ] It raises a ValueError
> Explanation: empty containers are falsy in Python.
> Topics: python, lists

## [Expert] py-e01
Given `def add(x, items=[]): items.append(x); return items`, what does the second call `add(2)` return after a first call `add(1)`?
- [ ] `[2]`
- [x] `[1, 2]`
- [ ] `[2, 1]`
- [ ] It raises a TypeError
> Explanation: default values are evaluated once at definition time, so the same list is shared across calls.
> Topics: python, functions, mutability

## [Expert] py-e02
What happens when you call `next()` on a generator that has already finished?
- [ ] It returns None
- [ ] It restarts from the beginning
- [x] It raises StopIteration
- [ ] It raises GeneratorExit
> Explanation: exhausted iterators, including generators, signal the end by raising StopIteration.
> Topics: python, generators, iterators

## [Expert] py-e03
Why do decorators commonly apply `@functools.wraps(func)` to their inner wrapper function?
- [x] To copy metadata such as `__name__` and `__doc__` from the wrapped function to the wrapper
- [ ] To make the wrapper run faster
- [ ] To allow the decorator to accept arguments
- [ ] To cache the wrapped function's results
> Explanation: without wraps, the decorated function would report the wrapper's name and docstring.
> Topics: python, decorators

## [Expert] py-e04
Which keyword lets a nested function rebind a variable defined in its enclosing (non-global) function?
- [ ] `global`
- [x] `nonlocal`
- [ ] `outer`
- [ ] `static`
> Explanation: nonlocal makes an assignment target the nearest enclosing function scope instead of creating a local.
> Topics: python, scope

## [Expert] py-e05
With a plain `@dataclass` decorator (default arguments), which method is NOT generated?
- [ ] `__init__`
- [ ] `__repr__`
- [ ] `__eq__`
- [x] `__lt__`
> Explanation: ordering methods are only generated with `order=True`.
> Topics: python, dataclasses

## [Expert] py-e06
What happens when a dataclass declares a field as `tags: list = []`?
- [ ] Each instance gets its own new empty list
- [ ] All instances silently share one list
- [x] A ValueError is raised when the class is defined, suggesting `default_factory`
- [ ] The field is ignored
> Explanation: dataclasses reject mutable defaults like lists and require `field(default_factory=list)`.
> Topics: python, dataclasses, mutability

## [Expert] py-e07
In a context manager class, what happens if `__exit__` returns True while an exception is propagating?
- [x] The exception is suppressed
- [ ] The exception is re-raised twice
- [ ] `__enter__` is called again
- [ ] A RuntimeError is raised
> Explanation: a truthy return value from `__exit__` tells Python the exception was handled.
> Topics: python, context-managers, exceptions

## [Expert] py-e08
A class defines `__repr__` but not `__str__`. What does `print(obj)` use?
- [x] `__repr__`
- [ ] The default `<object at 0x...>` text, ignoring `__repr__`
- [ ] Nothing; it raises an AttributeError
- [ ] `__format__` only
> Explanation: the default `object.__str__` falls back to calling `__repr__`.
> Topics: python, classes, dunder-methods

## [Expert] py-e09
Given `async def fetch(): ...`, what does calling `fetch()` without `await` return?
- [ ] The function's return value
- [x] A coroutine object that has not started running
- [ ] A Task already scheduled on the event loop
- [ ] None
> Explanation: calling an async function only creates a coroutine; it runs when awaited or wrapped in a task.
> Topics: python, asyncio

## [Expert] py-e10
In the default (GIL-enabled) CPython build, why does using threads rarely speed up pure-Python CPU-bound code?
- [x] Only one thread can execute Python bytecode at a time
- [ ] Threads are always run on a single CPU core by the OS
- [ ] Python threads are simulated with coroutines
- [ ] The interpreter copies memory between threads
> Explanation: the GIL serializes bytecode execution, so multiprocessing is usually used for CPU-bound parallelism.
> Topics: python, gil, concurrency

## [Expert] py-e11
Inside `def f(**kwargs):`, what is `kwargs`?
- [ ] A tuple of (name, value) pairs
- [x] A dict mapping argument names to values
- [ ] A list of values
- [ ] A namedtuple
> Explanation: extra keyword arguments are collected into a new dict.
> Topics: python, functions, args-kwargs

## [Expert] py-e12
Since which Python version is the insertion order of a regular `dict` guaranteed by the language specification?
- [ ] 3.5
- [ ] 3.6
- [x] 3.7
- [ ] 3.9
> Explanation: 3.6 preserved order as a CPython implementation detail, and 3.7 made it a language guarantee.
> Topics: python, dicts

## [Expert] py-e13
Does CPython check type hints like `def f(x: int) -> str:` when the function is called?
- [ ] Yes, it raises TypeError for wrong argument types
- [x] No, annotations are not enforced at runtime; tools like mypy check them statically
- [ ] Only for built-in types such as int and str
- [ ] Only when run with `python -O`
> Explanation: annotations are metadata; enforcement needs a static checker or a runtime validation library.
> Topics: python, typing

## [Expert] py-e14
Why does `except Exception:` not catch a KeyboardInterrupt?
- [ ] KeyboardInterrupt is not an exception
- [x] KeyboardInterrupt inherits from BaseException, not Exception
- [ ] Signals can never be caught in Python
- [ ] It does catch it
> Explanation: KeyboardInterrupt and SystemExit derive directly from BaseException so broad handlers do not swallow them.
> Topics: python, exceptions

## [Expert] py-e15
What is the result of `{1, 2, 3} & {2, 3, 4}`?
- [x] `{2, 3}`
- [ ] `{1, 2, 3, 4}`
- [ ] `{1, 4}`
- [ ] `{1}`
> Explanation: `&` is set intersection, returning elements present in both sets.
> Topics: python, sets

## [Master] py-m01
What does `[f() for f in [lambda: i for i in range(3)]]` evaluate to?
- [ ] `[0, 1, 2]`
- [x] `[2, 2, 2]`
- [ ] `[0, 0, 0]`
- [ ] It raises a NameError
> Explanation: closures look up `i` when called, not when defined, so every lambda sees its final value 2.
> Topics: python, scope, closures

## [Master] py-m02
After `x = [[0] * 3] * 3` and `x[0][0] = 1`, what is `x`?
- [ ] `[[1, 0, 0], [0, 0, 0], [0, 0, 0]]`
- [x] `[[1, 0, 0], [1, 0, 0], [1, 0, 0]]`
- [ ] `[[1, 1, 1], [0, 0, 0], [0, 0, 0]]`
- [ ] It raises a TypeError
> Explanation: multiplying the outer list copies references, so all three rows are the same inner list object.
> Topics: python, lists, mutability

## [Master] py-m03
Given `t = ([1],)`, what happens when you run `t[0] += [2]`?
- [ ] t becomes `([1, 2],)` with no error
- [ ] A TypeError is raised and t is unchanged
- [x] A TypeError is raised, but t is nonetheless `([1, 2],)`
- [ ] t becomes `([1], [2])`
> Explanation: the list is extended in place first, then the assignment back into the tuple item fails.
> Topics: python, mutability, data-types

## [Master] py-m04
With `class A: pass`, `class B(A): pass`, `class C(A): pass` and `class D(B, C): pass`, what is `D.__mro__`?
- [ ] D, B, A, C, object
- [x] D, B, C, A, object
- [ ] D, C, B, A, object
- [ ] D, A, B, C, object
> Explanation: C3 linearization keeps local precedence order and places shared base A after both B and C.
> Topics: python, classes, inheritance

## [Master] py-m05
A class defines `__eq__` but not `__hash__`. What happens when you try to put an instance in a set?
- [ ] It works using the identity-based default hash
- [x] It raises TypeError: unhashable type
- [ ] It works but all instances hash to 0
- [ ] Python generates `__hash__` from the instance's fields
> Explanation: defining `__eq__` without `__hash__` implicitly sets `__hash__` to None.
> Topics: python, dunder-methods, sets

## [Master] py-m06
What happens when you call `gen.send(5)` on a freshly created generator that has not yet been started?
- [ ] The generator receives 5 as the value of its first yield
- [x] It raises TypeError, because a just-started generator can only be sent None
- [ ] The value is queued for the first yield
- [ ] It raises StopIteration
> Explanation: a generator must first be advanced to a yield with `next()` or `send(None)` before it can receive values.
> Topics: python, generators

## [Master] py-m07
A function's body is `try: return 1` followed by `finally: return 2`. What does calling it return?
- [ ] 1
- [x] 2
- [ ] None
- [ ] It raises a SyntaxError
> Explanation: a return in finally overrides the pending return value (and CPython 3.14 emits a SyntaxWarning for it).
> Topics: python, exceptions

## [Master] py-m08
What is the main effect of defining `__slots__ = ("x", "y")` in a class that directly subclasses `object`?
- [x] Instances get no `__dict__`, saving memory and preventing assignment of other attribute names
- [ ] Attributes x and y become read-only
- [ ] The class becomes immutable and hashable
- [ ] Attribute access becomes thread-safe
> Explanation: slots replace the per-instance dict with fixed descriptors, so undeclared attributes raise AttributeError.
> Topics: python, classes, internals

## [Master] py-m09
When an attribute name exists both in an instance's `__dict__` and as a descriptor on its class, which wins on lookup?
- [x] A data descriptor (defining `__set__` or `__delete__`) wins; a non-data descriptor loses to the instance dict
- [ ] The instance `__dict__` always wins
- [ ] The class attribute always wins
- [ ] Python raises an AttributeError due to the ambiguity
> Explanation: `object.__getattribute__` checks data descriptors first, then the instance dict, then non-data descriptors.
> Topics: python, classes, descriptors

## [Master] py-m10
With `await asyncio.gather(a(), b(), c())` and the default `return_exceptions=False`, what happens if `a()` raises?
- [ ] All other awaitables are cancelled and the exception propagates
- [x] The exception propagates to the awaiting code, while the other awaitables are not cancelled and keep running
- [ ] The exception is returned in the result list
- [ ] gather waits for all to finish, then raises an ExceptionGroup
> Explanation: gather propagates the first exception immediately but does not cancel the remaining tasks.
> Topics: python, asyncio

## [Master] py-m11
What is the effect of calling `time.sleep(2)` inside an `async def` coroutine running on asyncio?
- [ ] Only that coroutine pauses; other tasks keep running
- [x] The whole event loop is blocked for 2 seconds, so no other task runs
- [ ] asyncio automatically converts it into `asyncio.sleep(2)`
- [ ] It raises a RuntimeError
> Explanation: time.sleep is a blocking call that never yields to the loop; `await asyncio.sleep()` must be used instead.
> Topics: python, asyncio, debugging

## [Master] py-m12
Why do the asyncio docs advise keeping a reference to the object returned by `asyncio.create_task()`?
- [x] The event loop keeps only weak references to tasks, so an unreferenced task may be garbage-collected before it finishes
- [ ] Otherwise the task never starts running
- [ ] Tasks without references run in a separate thread
- [ ] Exceptions from the task are raised in the caller immediately otherwise
> Explanation: storing tasks (for example in a set or a TaskGroup) prevents them disappearing mid-execution.
> Topics: python, asyncio

## [Master] py-m13
Two threads each run `counter += 1` one million times on a shared global int in GIL-enabled CPython. Which is true?
- [ ] The result is always exactly 2,000,000 because the GIL makes `+=` atomic
- [x] The result can be less than 2,000,000 because `+=` is a read-modify-write of several bytecodes
- [ ] The program raises a RuntimeError about concurrent modification
- [ ] The result is always exactly 1,000,000
> Explanation: a thread switch can occur between loading and storing the value, so a Lock is needed.
> Topics: python, gil, concurrency

## [Master] py-m14
Given `x = float("nan")`, what are `x == x` and `x in [x]`?
- [ ] True and True
- [ ] False and False
- [x] False and True
- [ ] True and False
> Explanation: NaN never equals itself, but container membership checks identity before equality.
> Topics: python, is-vs-equals, edge-cases

## [Master] py-m15
What does `raise ValueError("bad input") from None` do inside an `except KeyError:` block?
- [ ] Re-raises the KeyError with a new message
- [x] Raises the ValueError and suppresses display of the original KeyError context in the traceback
- [ ] Raises a ValueError whose `__cause__` is the KeyError
- [ ] Discards both exceptions
> Explanation: `from None` sets `__suppress_context__`, hiding the "During handling of the above exception" chain.
> Topics: python, exceptions, debugging

## [Master] py-m16
When Python executes `@retry(times=3)` placed above `def fetch(): ...`, what happens at definition time?
- [ ] `retry` is called with `fetch` and `times=3` together
- [x] `retry(times=3)` is called first, and its return value is then called with `fetch`
- [ ] Nothing happens until `fetch()` is first called
- [ ] `fetch` is called three times
> Explanation: a decorator expression is evaluated first and the resulting callable decorates the function.
> Topics: python, decorators

## [Master] py-m17
What does `isinstance(obj, MyProto)` do when `MyProto` subclasses `typing.Protocol` but is not decorated with `@runtime_checkable`?
- [ ] It checks the methods structurally and returns True or False
- [ ] It always returns False
- [x] It raises a TypeError
- [ ] It checks only nominal inheritance
> Explanation: protocols support isinstance checks only when marked with `@typing.runtime_checkable`.
> Topics: python, typing

## [Master] py-m18
Given `it = iter([1, 2, 3])`, what does `list(zip(it, it))` return?
- [ ] `[(1, 1), (2, 2), (3, 3)]`
- [x] `[(1, 2)]`
- [ ] `[(1, 2), (3, None)]`
- [ ] `[(1, 2), (3,)]`
> Explanation: both zip arguments are the same iterator, so pairs consume consecutive items and the leftover 3 is dropped.
> Topics: python, iterators
