<!-- Kenly seed quiz: PostgreSQL. Tracks: Beginner 4, Expert 5, Master 6 per attempt (pools 12/15/18). -->

## [Beginner] pg-b01
Which rows does an `INNER JOIN` return?
- [x] Only rows that have a match in both tables
- [ ] All rows from the left table, matched or not
- [ ] All rows from both tables
- [ ] Every combination of rows from both tables
> Explanation: an inner join keeps only row pairs that satisfy the join condition.
> Topics: postgresql, joins

## [Beginner] pg-b02
In `customers LEFT JOIN orders ON ...`, what appears for a customer with no orders?
- [ ] The customer is omitted
- [x] The customer row, with NULLs in the orders columns
- [ ] An error is raised
- [ ] The customer row, with zeros in the orders columns
> Explanation: a left join keeps every left-side row and fills unmatched right-side columns with NULL.
> Topics: postgresql, joins, null

## [Beginner] pg-b03
Which condition correctly finds rows where `email` has no value?
- [ ] `WHERE email = NULL`
- [x] `WHERE email IS NULL`
- [ ] `WHERE email == NULL`
- [ ] `WHERE email = ''`
> Explanation: any comparison with NULL using `=` yields NULL, not true, so `IS NULL` must be used.
> Topics: postgresql, null

## [Beginner] pg-b04
What is the difference between `WHERE` and `HAVING`?
- [x] WHERE filters rows before grouping; HAVING filters groups after aggregation
- [ ] HAVING filters rows before grouping; WHERE filters groups
- [ ] They are interchangeable
- [ ] HAVING can only be used with ORDER BY
> Explanation: HAVING conditions can reference aggregates such as `count(*)` because they apply to groups.
> Topics: postgresql, group-by

## [Beginner] pg-b05
What does a `PRIMARY KEY` constraint guarantee for its column(s)?
- [ ] Only that values are unique
- [ ] Only that values are not null
- [x] Values are unique and not null
- [ ] Values are auto-incremented
> Explanation: a primary key combines UNIQUE and NOT NULL and creates a unique B-tree index.
> Topics: postgresql, constraints

## [Beginner] pg-b06
Which index type does `CREATE INDEX idx ON users (email);` create by default?
- [x] B-tree
- [ ] Hash
- [ ] GIN
- [ ] BRIN
> Explanation: B-tree is the default access method and supports equality and range queries.
> Topics: postgresql, indexes

## [Beginner] pg-b07
After `BEGIN; UPDATE accounts SET balance = 0; ROLLBACK;`, what is the state of `accounts`?
- [ ] All balances are 0
- [x] Unchanged; the update was undone
- [ ] Only the first row was changed
- [ ] The table is locked until COMMIT
> Explanation: ROLLBACK discards every change made in the transaction.
> Topics: postgresql, transactions

## [Beginner] pg-b08
What does a FOREIGN KEY on `orders.customer_id` referencing `customers(id)` enforce?
- [ ] That every customer has at least one order
- [x] That each non-null `customer_id` matches an existing `customers.id`
- [ ] That `customer_id` is unique in orders
- [ ] That orders are deleted when the table is vacuumed
> Explanation: foreign keys maintain referential integrity between the referencing and referenced tables.
> Topics: postgresql, foreign-keys, constraints

## [Beginner] pg-b09
How does `count(phone)` differ from `count(*)`?
- [x] `count(phone)` skips rows where phone is NULL
- [ ] `count(phone)` counts distinct phone values
- [ ] They always return the same number
- [ ] `count(*)` skips rows containing any NULL
> Explanation: `count(expr)` counts only non-null values, while `count(*)` counts all rows.
> Topics: postgresql, group-by, null

## [Beginner] pg-b10
What is PostgreSQL's default transaction isolation level?
- [ ] Read Uncommitted
- [x] Read Committed
- [ ] Repeatable Read
- [ ] Serializable
> Explanation: by default each statement sees data committed before that statement began.
> Topics: postgresql, transactions, isolation

## [Beginner] pg-b11
What does `SELECT DISTINCT city FROM users;` return?
- [ ] Every city value, including duplicates
- [x] Each different city value once
- [ ] Only cities that appear exactly once
- [ ] The number of cities
> Explanation: DISTINCT removes duplicate rows from the result.
> Topics: postgresql, select

## [Beginner] pg-b12
For a `jsonb` column `data`, what type does `data ->> 'name'` return?
- [x] text
- [ ] jsonb
- [ ] json
- [ ] varchar(255)
> Explanation: `->` returns jsonb, whereas `->>` extracts the value as text.
> Topics: postgresql, jsonb

## [Expert] pg-e01
What is the key difference between `EXPLAIN` and `EXPLAIN ANALYZE`?
- [ ] ANALYZE also updates the table statistics
- [x] EXPLAIN ANALYZE actually executes the statement and reports real row counts and timings
- [ ] EXPLAIN ANALYZE only works on SELECT
- [ ] There is no difference
> Explanation: because it executes the query, wrap data-modifying statements in a transaction you roll back.
> Topics: postgresql, explain

## [Expert] pg-e02
Given `CREATE INDEX ON orders (created_at) WHERE status = 'open';`, which query can use this partial index?
- [x] `SELECT * FROM orders WHERE status = 'open' AND created_at > now() - interval '1 day'`
- [ ] `SELECT * FROM orders WHERE created_at > now() - interval '1 day'`
- [ ] `SELECT * FROM orders WHERE status = 'closed'`
- [ ] `SELECT * FROM orders WHERE status <> 'open'`
> Explanation: the planner uses a partial index only when the query's WHERE clause implies the index predicate.
> Topics: postgresql, indexes, partial-index

## [Expert] pg-e03
Queries filter with `WHERE lower(email) = $1`. Which index lets them use an index scan?
- [ ] `CREATE INDEX ON users (email)`
- [x] `CREATE INDEX ON users (lower(email))`
- [ ] `CREATE INDEX ON users USING gin (email)`
- [ ] `CREATE UNIQUE INDEX ON users (upper(email))`
> Explanation: an expression index matches only queries that use the same expression.
> Topics: postgresql, indexes, expression-index

## [Expert] pg-e04
Which index best supports `WHERE attrs @> '{"color": "red"}'` on a `jsonb` column?
- [ ] A B-tree index on attrs
- [x] A GIN index on attrs
- [ ] A hash index on attrs
- [ ] A BRIN index on attrs
> Explanation: GIN indexes with the jsonb_ops or jsonb_path_ops operator class support the `@>` containment operator.
> Topics: postgresql, jsonb, indexes

## [Expert] pg-e05
In `INSERT ... ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name`, what does `EXCLUDED` refer to?
- [ ] The existing row in the table
- [x] The row that was proposed for insertion
- [ ] Rows deleted by the statement
- [ ] A system table of conflicts
> Explanation: EXCLUDED holds the values that failed to insert, while the table name refers to the existing row.
> Topics: postgresql, upsert

## [Expert] pg-e06
What must exist for `INSERT ... ON CONFLICT (email) DO NOTHING` to work?
- [ ] A trigger on the table
- [x] A unique index or constraint that matches the `email` conflict target
- [ ] A primary key on email specifically
- [ ] SERIALIZABLE isolation
> Explanation: without a matching unique index or exclusion constraint, PostgreSQL raises an error for the conflict target.
> Topics: postgresql, upsert, constraints

## [Expert] pg-e07
For salaries 100, 100, 90 ordered descending, what does `RANK() OVER (ORDER BY salary DESC)` return?
- [ ] 1, 2, 3
- [ ] 1, 1, 2
- [x] 1, 1, 3
- [ ] 1, 2, 2
> Explanation: RANK gives ties the same rank and leaves gaps, unlike DENSE_RANK which would give 1, 1, 2.
> Topics: postgresql, window-functions

## [Expert] pg-e08
Which feature is needed to walk an employee-manager hierarchy of unknown depth in a single query?
- [ ] A LATERAL join
- [x] `WITH RECURSIVE`
- [ ] A window function with PARTITION BY
- [ ] GROUP BY ROLLUP
> Explanation: a recursive CTE repeatedly joins its own output until no new rows are produced.
> Topics: postgresql, cte

## [Expert] pg-e09
What does a plain `VACUUM` (without FULL) do?
- [ ] Rewrites the table into a new file and returns all free space to the OS
- [x] Marks space used by dead row versions as reusable without blocking normal reads and writes
- [ ] Deletes rows older than a configured age
- [ ] Rebuilds all indexes from scratch
> Explanation: VACUUM FULL rewrites the table under an ACCESS EXCLUSIVE lock, but plain VACUUM runs alongside normal traffic.
> Topics: postgresql, vacuum, mvcc

## [Expert] pg-e10
When you declare a FOREIGN KEY on `orders.customer_id`, does PostgreSQL automatically index `orders.customer_id`?
- [ ] Yes, always
- [x] No; only the referenced side needs a unique index, so you usually add one on the referencing column yourself
- [ ] Yes, but only if the table is small
- [ ] Only when ON DELETE CASCADE is set
> Explanation: missing indexes on referencing columns make joins and deletes on the parent table slow.
> Topics: postgresql, foreign-keys, indexes

## [Expert] pg-e11
What does `SELECT * FROM a WHERE id NOT IN (SELECT a_id FROM b)` return if `b.a_id` contains a NULL?
- [ ] All rows of a not present in b, ignoring the NULL
- [x] No rows
- [ ] All rows of a
- [ ] An error
> Explanation: `x NOT IN (..., NULL)` is never true, so use NOT EXISTS for anti-joins.
> Topics: postgresql, null

## [Expert] pg-e12
Why is a connection pooler such as PgBouncer commonly placed in front of PostgreSQL?
- [ ] PostgreSQL only accepts one connection at a time
- [x] Each connection is a separate backend process, so many short-lived or idle connections are expensive
- [ ] It encrypts traffic, which PostgreSQL cannot do
- [ ] It is required for replication
> Explanation: pooling reuses a small number of server connections across many clients.
> Topics: postgresql, connection-pooling

## [Expert] pg-e13
In PostgreSQL 15 and later, can an ordinary role create tables in the `public` schema of a new database by default?
- [ ] Yes, PUBLIC has CREATE on the public schema
- [x] No, CREATE on the public schema is no longer granted to PUBLIC
- [ ] Only if the role is named public
- [ ] Only for temporary tables in public
> Explanation: PostgreSQL 15 revoked the default CREATE privilege on the public schema from all users except the database owner.
> Topics: postgresql, roles, privileges

## [Expert] pg-e14
In table `emp(id primary key, dept, name)`, what happens with `SELECT dept, name, count(*) FROM emp GROUP BY dept;`?
- [ ] It returns an arbitrary name per dept
- [x] It fails because `name` must appear in GROUP BY or be used in an aggregate
- [ ] It returns one row per employee
- [ ] It returns the first name alphabetically
> Explanation: ungrouped columns are only allowed when functionally dependent on a grouped primary key.
> Topics: postgresql, group-by

## [Expert] pg-e15
What does `SELECT '{"a": 1, "a": 2}'::jsonb;` return?
- [ ] `{"a": 1, "a": 2}`
- [ ] `{"a": 1}`
- [x] `{"a": 2}`
- [ ] An error about duplicate keys
> Explanation: jsonb keeps only the last value for duplicate keys, unlike json which stores the input text verbatim.
> Topics: postgresql, jsonb

## [Master] pg-m01
Under MVCC, what physically happens when PostgreSQL executes an UPDATE on a row?
- [ ] The row is overwritten in place
- [x] A new row version is written and the old one is marked expired, to be removed later by VACUUM
- [ ] The old version is moved to an undo log
- [ ] The row is locked and copied into the WAL only
> Explanation: PostgreSQL keeps old tuple versions in the heap so concurrent snapshots can still see them.
> Topics: postgresql, mvcc

## [Master] pg-m02
Why must VACUUM eventually freeze old tuples even on tables that are never updated?
- [ ] To reclaim disk space from inserts
- [x] Transaction IDs are 32-bit and wrap around, so old XIDs must be frozen to stay visible
- [ ] To refresh planner statistics
- [ ] To compact indexes
> Explanation: without freezing, wraparound would make old rows appear to be in the future, so autovacuum forces anti-wraparound vacuums.
> Topics: postgresql, vacuum, mvcc

## [Master] pg-m03
Which condition allows a HOT (heap-only tuple) update?
- [x] No indexed column changes and the new version fits on the same heap page
- [ ] The table has no primary key
- [ ] The update runs at SERIALIZABLE isolation
- [ ] The row is smaller than 2 kB
> Explanation: HOT avoids new index entries, which is why a lower fillfactor can help update-heavy tables.
> Topics: postgresql, mvcc, internals

## [Master] pg-m04
At REPEATABLE READ, transaction T1 updates a row that T2 modified and committed after T1's snapshot was taken. What happens to T1?
- [ ] It silently overwrites T2's change
- [ ] It re-reads the row and applies its update on top
- [x] It fails with "could not serialize access due to concurrent update"
- [ ] It waits forever
> Explanation: unlike Read Committed, Repeatable Read refuses to modify rows changed since its snapshot, so the app must retry.
> Topics: postgresql, isolation, transactions

## [Master] pg-m05
What must applications using SERIALIZABLE isolation be prepared to do?
- [ ] Take explicit table locks before every query
- [x] Retry transactions that fail with SQLSTATE 40001 (serialization_failure)
- [ ] Avoid reading tables that others write
- [ ] Disable autovacuum
> Explanation: Serializable Snapshot Isolation aborts transactions whose concurrent execution could not match any serial order.
> Topics: postgresql, isolation, transactions

## [Master] pg-m06
How does PostgreSQL handle a deadlock between two transactions?
- [ ] Both wait until statement_timeout expires
- [x] After deadlock_timeout it runs a check and aborts one of them with a deadlock_detected error
- [ ] It rolls back both transactions
- [ ] It prevents deadlocks by ordering locks automatically
> Explanation: the deadlock detector runs once a lock wait exceeds deadlock_timeout (1s by default) and cancels one victim with SQLSTATE 40P01.
> Topics: postgresql, locks, deadlocks

## [Master] pg-m07
Multiple workers pull jobs from a queue table. Which clause lets each grab different rows without blocking on one another?
- [ ] `FOR SHARE`
- [ ] `FOR UPDATE NOWAIT`
- [x] `FOR UPDATE SKIP LOCKED`
- [ ] `LOCK TABLE jobs IN EXCLUSIVE MODE`
> Explanation: SKIP LOCKED ignores rows already locked by other transactions instead of waiting or erroring.
> Topics: postgresql, locks

## [Master] pg-m08
What remains if `CREATE INDEX CONCURRENTLY` fails partway (for example on a uniqueness violation)?
- [ ] Nothing; the operation is fully rolled back
- [x] An INVALID index that is maintained on writes but not used by queries, and must be dropped or rebuilt
- [ ] A valid but partial index
- [ ] The table is left locked
> Explanation: because it is not run as a single transaction, a failed concurrent build leaves an invalid index behind.
> Topics: postgresql, indexes, debugging

## [Master] pg-m09
On PostgreSQL 11 or later, what does `ALTER TABLE big ADD COLUMN flag boolean NOT NULL DEFAULT false;` do?
- [ ] Rewrites every row of the table
- [x] Completes quickly without a table rewrite, storing the default in the catalog
- [ ] Fails because NOT NULL columns cannot be added to non-empty tables
- [ ] Adds the column but leaves existing rows NULL
> Explanation: non-volatile defaults are stored as metadata and returned for existing rows, though a brief ACCESS EXCLUSIVE lock is still needed.
> Topics: postgresql, locks, internals

## [Master] pg-m10
An `ALTER TABLE` waits behind a long-running SELECT on the same table. Why do new simple SELECTs on that table also hang?
- [ ] ALTER TABLE disables the table's indexes
- [x] They queue behind the ALTER's pending ACCESS EXCLUSIVE lock request, which conflicts with their ACCESS SHARE locks
- [ ] Autovacuum is blocking them
- [ ] The table has too many dead tuples
> Explanation: lock requests are granted in queue order, which is why setting lock_timeout before DDL is recommended.
> Topics: postgresql, locks, debugging

## [Master] pg-m11
Row-level security is enabled on a table and policies exist. Who still bypasses the policies by default?
- [ ] Every role with SELECT privilege
- [x] Superusers, roles with BYPASSRLS, and the table owner unless FORCE ROW LEVEL SECURITY is set
- [ ] Nobody
- [ ] Only roles that are members of PUBLIC
> Explanation: table owners are exempt from their own table's policies unless `ALTER TABLE ... FORCE ROW LEVEL SECURITY` is used.
> Topics: postgresql, row-level-security

## [Master] pg-m12
After `ALTER TABLE docs ENABLE ROW LEVEL SECURITY;` with no policies created, what does a non-owner role with SELECT privilege see?
- [ ] All rows
- [x] No rows
- [ ] An error on every query
- [ ] Only rows it inserted
> Explanation: with RLS enabled and no policies, a default-deny policy applies to roles subject to RLS.
> Topics: postgresql, row-level-security

## [Master] pg-m13
EXPLAIN ANALYZE shows a node with `rows=1` estimated but `actual rows=250000`, and a nested loop is chosen. What is the most likely first fix?
- [ ] Increase work_mem
- [x] Run ANALYZE so the planner has up-to-date statistics
- [ ] Add more CPU cores
- [ ] Run VACUUM FULL
> Explanation: large misestimates usually come from stale or insufficient statistics, leading to poor join choices.
> Topics: postgresql, explain, debugging

## [Master] pg-m14
Which practice breaks when clients go through PgBouncer in transaction pooling mode?
- [ ] Using `SET LOCAL` inside a transaction
- [x] Using a session-level `SET search_path` and expecting it to persist on later transactions
- [ ] Running a SELECT outside an explicit transaction
- [ ] Committing a transaction
> Explanation: each transaction may run on a different server connection, so session state does not carry over.
> Topics: postgresql, connection-pooling

## [Master] pg-m15
With `UNIQUE (email)` on a nullable column, how many rows can have `email` NULL by default?
- [ ] At most one
- [x] Any number
- [ ] None; UNIQUE implies NOT NULL
- [ ] One per transaction
> Explanation: NULLs are distinct by default, and PostgreSQL 15 added `UNIQUE NULLS NOT DISTINCT` to allow only one.
> Topics: postgresql, constraints, null

## [Master] pg-m16
In PostgreSQL 12 and later, how is a non-recursive, side-effect-free CTE that is referenced once treated by default?
- [ ] It is always materialized as an optimization fence
- [x] It is inlined into the outer query, unless `AS MATERIALIZED` is specified
- [ ] It is executed in parallel
- [ ] It is cached across queries
> Explanation: before version 12 CTEs were always materialized; now `MATERIALIZED` and `NOT MATERIALIZED` control this.
> Topics: postgresql, cte, internals

## [Master] pg-m17
Why does `last_value(x) OVER (ORDER BY x)` usually not return the partition's last value?
- [x] With ORDER BY, the default frame ends at the current row (including its peers)
- [ ] last_value ignores ORDER BY
- [ ] last_value requires PARTITION BY
- [ ] It returns NULL for all but the last row
> Explanation: the default frame is RANGE BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW, so the frame must be extended to UNBOUNDED FOLLOWING.
> Topics: postgresql, window-functions

## [Master] pg-m18
EXPLAIN ANALYZE shows an `Index Only Scan` with a large `Heap Fetches` count. What is the usual cause?
- [ ] The index is corrupted
- [x] Many pages are not marked all-visible in the visibility map, so VACUUM has not run recently enough
- [ ] The query selects columns not in the index
- [ ] The table has no primary key
> Explanation: index-only scans skip the heap only for pages the visibility map marks all-visible.
> Topics: postgresql, vacuum, indexes
