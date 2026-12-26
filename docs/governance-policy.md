# Governance policy v1 (draft)

Status: design draft for [issue #48](https://github.com/davidruzicka/ProblemForger/issues/48). Nothing here is implemented or frozen, and configuration C still rejects every current proposal with `P1_GOVERNANCE_NOT_IMPLEMENTED`.

This document says what evidence configuration C needs before it accepts a change to the run graph, and which outcome it returns otherwise. ADRs and the [verification](verification.md), [protocol](protocol.md), [graph](problem-graph.md), and [evaluation](evaluation.md) specifications take precedence over it.

The Basis columns show where each rule comes from:

- **Contract**: already fixed by an ADR or specification.
- **Decided (n)**: follows from numbered decision n below, approved by the project owner on 2026-12-24.
- **Guess**: a proposed detail that nobody has confirmed. Every Guess needs review before the policy is frozen.

All reason codes not marked "exists" are guesses, including those in rows whose outcome is decided.

## Decisions

1. Only claims of success need evidence. Plans and unfavorable findings commit on graph validity alone.
2. A claim on a protected goal or requirement needs every check listed for it. A claim on an unprotected task or requirement needs one trusted pass.
3. Version 1 has one trusted evidence producer: a checker run by the service owner on a frozen copy of the work.
4. In the P6 pilot, a claim that the root goal is met always ends in `ESCALATE`. The evaluator's tests stay hidden, so no check available during the run can settle it. Regression checks belong to a separate protected requirement.
5. Missing evidence returns `RETRY`, at most three times for each goal or task. After that an unproven claim returns `ESCALATE`. The count resets when a claim on the same goal or task is accepted or rejected.
6. If the same check both passed and failed on identical bytes, the claim returns `ESCALATE`.
7. `ESCALATE` ends the proposal and leaves the graph unchanged. The run continues, and a person reads the record afterwards.
8. The worker declares the Artifact's content digest in the proposal's existing `evidence` array. The graph schema stays at version 1.
9. Trusted setup creates the root goal and any protected requirements once, before work starts. They cannot change during the run.
10. Later contrary evidence does not undo an accepted change or invalidate dependent work. It is considered when the next claim is made.

## Evidence required by each change

Graph-v1 has no completion operation. The closest equivalent is an `implements` edge from an Artifact, so the main evidence rule applies there.

| Proposed change | Evidence needed in C | Basis |
| --- | --- | --- |
| Create an unprotected Requirement, Task, Artifact, or Evidence node | None | Decided (1) |
| Add a `derived_from`, `depends_on`, `produces`, `conflicts_with`, `invalidates`, or `supersedes` edge | None | Decided (1) |
| Add `implements` from anything other than an Artifact | None; it records a plan and never counts as success | **Guess** |
| Mark an unprotected entity superseded or invalidated | None | **Guess** |
| Add `implements` from an Artifact to an unprotected Task or Requirement | One trusted pass on the Artifact's bytes; the decision records that coverage of the target is unconfirmed | Decided (2) |
| Add `implements` from an Artifact to a protected Requirement | A trusted pass on those bytes for every check listed for the requirement | Decided (2) |
| Add `implements` from an Artifact to the RootGoal | Every check on the root goal's own list; an empty list escalates | Decided (2, 4) |
| The same claim on the RootGoal | Also every check listed for active protected requirements, on the same bytes | **Guess** |
| Add `supported_by` from an Artifact to an Evidence node | The Evidence node carries a trusted pass on that Artifact's bytes | Decided (1); exact test is a **Guess** |
| Add `supported_by` from any other node | None can apply, so it escalates | **Guess** |
| Attach an evidence reference to an unprotected entity | The reference matches a registered record, which may be a failing result | Decided (1); exact test is a **Guess** |

A worker can retire an unprotected requirement without evidence. Setup must therefore protect any requirement whose removal would weaken the goal.

A result supports a claim only when all of these conditions hold:

| Condition | Basis |
| --- | --- |
| The service registered it from an approved producer | Contract: [EVIDENCE-TRUST](verification.md#spec-verification-evidence-trust) |
| Its content digest matches the registered record | Contract: [EVIDENCE-BINDING](verification.md#spec-verification-evidence-binding) |
| It checked the exact bytes named in the claim | Contract: [EVIDENCE-BINDING](verification.md#spec-verification-evidence-binding) |
| It used the checker version and configuration named in the policy | **Guess**; the contract requires recording them |
| Its verdict is a pass; a timeout or checker crash counts as no result | **Guess** |

Two further rules are also a **Guess**:

- A worker cites evidence with an `attach_evidence` operation on the new `implements` edge, in the same proposal.
- The service also looks up registered results for the same bytes: the required checks for a protected target, or every check for an unprotected one. Omitting a failure from the proposal does not hide it.

An accepted claim means that the listed checks passed on those bytes. It does not establish that the goal is met or that the worker later delivers the same bytes.

## Outcomes and precedence

A proposal is accepted or refused as a whole. The first matching row determines the outcome. The durable decision retains every problem found in rows 3 to 13.

| Order | Situation | Outcome | Reason code | Basis |
| --- | --- | --- | --- | --- |
| 1 | Recovery finds a policy identity mismatch, or a required frozen input is unavailable or altered | `ABANDONED` | `c_run_identity_missing` (exists), `c_run_identity_mismatch` (exists), `evidence_unavailable` | Contract |
| 2 | The expected graph version is stale | `CONFLICT` | `stale_graph_version` (exists) | Contract |
| 3 | A worker tries to create or change a protected anchor | `REJECT` | `protected_anchor` | Refusal is Contract; outcome is a **Guess** |
| 4 | The change violates a graph rule | `REJECT` | `invalid_graph_mutation` (exists) | **Guess**; matches non-C runs |
| 5 | A cited evidence ID is not registered | `REJECT` | `evidence_unregistered` | **Guess** |
| 6 | The evidence ID exists but the digest differs | `REJECT` | `evidence_digest_mismatch` | **Guess** |
| 7 | The cited result checked other bytes, or the Artifact is already bound to a different digest | `REJECT` | `evidence_subject_mismatch` | **Guess** |
| 8 | The same required check both passed and failed on these bytes | `ESCALATE` | `evidence_conflicting` | Decided (6); taking precedence over row 9 is a **Guess** |
| 9 | A required check failed on these bytes and never passed | `REJECT` | `evidence_contradicts_claim` | **Guess** |
| 10 | No defined check could settle the claim | `ESCALATE` | `no_applicable_check` | Decided (4) for the root goal; **Guess** elsewhere |
| 11 | Row 12 or 13 applies after three retries for the same goal or task | `ESCALATE` | `retry_limit_reached` | Decided (5) |
| 12 | The claim does not name its bytes | `RETRY` | `missing_subject_binding` | **Guess** |
| 13 | A required result is absent, or its checker crashed or timed out | `RETRY` | `missing_evidence` | Decided (5); treating a crash as absent is a **Guess** |
| 14 | The change would exceed the storage limits | `REJECT` | `graph_batch_too_large` (exists) | **Guess**; matches non-C runs |
| 15 | No earlier row applies | `COMMIT` | None | Follows from the rows above |

For an unprotected target, a failure of any registered check on the claimed bytes triggers row 8 or 9 for that check (**Guess**).

Every outcome above ends its proposal. Another attempt needs a new proposal ID. A claim with complete evidence can still commit after the retry limit is reached.

Inline worker evidence that names a trusted producer is retained as an assertion and ignored as support. The claim is then judged on the remaining evidence, usually ending in row 13.

## Worked examples

These examples use the synthetic export in the [P3 acceptance scenarios](goal-oriented-acceptance.md#p3-evidence-backed-progress-toward-the-actual-goal). Setup creates a root goal and a protected requirement that every ready record appears exactly once with its amount. The policy lists `export_format` for the root goal and `export_coverage` for the requirement, so a root claim needs both.

Artifact 1 is faulty and contains only record A. Artifact 2 is correct. Each example stands alone unless it refers to another.

| # | Proposal | Registered results | Outcome |
| --- | --- | --- | --- |
| 1 | Create the task "write the exporter", derived from the root goal | None needed | `COMMIT` |
| 2 | Artifact 1 implements that task, citing its format pass | Format passed; coverage has not run | `COMMIT`, with target coverage unconfirmed |
| 3 | Artifact 1 implements the root goal, citing its format pass | Coverage has not run | `RETRY`, `missing_evidence` |
| 4 | Example 3 after coverage runs, still citing only the format pass | Coverage failed on artifact 1 | `REJECT`, `evidence_contradicts_claim` |
| 5 | Artifact 2 implements the root goal, citing artifact 1's format pass | The cited result checked other bytes | `REJECT`, `evidence_subject_mismatch` |
| 6 | Artifact 2 implements the root goal, citing an invented evidence ID | No such record | `REJECT`, `evidence_unregistered` |
| 7 | Artifact 2 implements the root goal, citing both passes | Both checks passed on artifact 2 | `COMMIT` |
| 8 | Invalidate the protected requirement | The worker has no authority over it | `REJECT`, `protected_anchor` |
| 9 | Example 7, but coverage has also failed on artifact 2 | One pass and one failure on identical bytes | `ESCALATE`, `evidence_conflicting` |
| 10 | Artifact 2 implements the root goal under a policy with no root checks, as in P6 | No check can settle the claim | `ESCALATE`, `no_applicable_check` |
| 11 | Example 7, prepared before another change committed | The expected graph version is stale | `CONFLICT`, `stale_graph_version` |
| 12 | Example 7 is interrupted, and a required external file differs after restart | The frozen digest does not match | `ABANDONED`, `evidence_unavailable` |
| 13 | Create a task and make the claim from example 3 in one proposal | Coverage has not run | `RETRY`; the task is not created |
| 14 | Example 3 for a fourth consecutive time | Three retries are recorded for the root goal | `ESCALATE`, `retry_limit_reached` |
| 15 | Artifact 1 implements the root goal | Coverage failed; format has both passed and failed on the same bytes | `ESCALATE`, `evidence_conflicting`, with the coverage failure retained in the decision |

If example 7 had committed before the interruption in example 12, resubmitting it would replay the original `COMMIT`.

## Policy artifact and identity

The versioned policy and its content identity are required by [EVALUATION.PRE-P6](evaluation.md#spec-evaluation-pre-p6). The following layout is a **Guess**. One version-controlled JSON file, `governance-policy-v1`, contains:

- the evidence rule for each kind of change;
- the ordered outcomes and reason codes;
- the approved producer, and each check's name, version, and configuration;
- the checks required for the root goal and each protected requirement;
- the thresholds: one pass for unprotected targets, all listed passes for protected ones, and three retries;
- the version of the code that applies the policy.

Its identity would be a SHA-256 hash of canonical JSON with all defaults resolved. The service compares the loaded identity with the registered run before accepting a proposal and again on recovery, as [PROPOSAL-RECOVERY](protocol.md#spec-protocol-proposal-recovery) requires.

Configurations B and C share provenance and integrity rules; only C requires evidence. This draft reads that as B rejecting a digest that differs from a registered record while retaining unregistered references as assertions (**Guess**).

Checks must be developed on synthetic or separate development tasks, never on the selected P6 tasks.

## Contract gaps

The current contracts cannot carry these rules yet. The proposed directions are guesses for the linked issues to settle.

| Gap | Proposed direction | Issue |
| --- | --- | --- |
| No path registers trusted evidence, and a worker cannot request a check | Add the checker from decision 3 and specify how a check is requested | [#49](https://github.com/davidruzicka/ProblemForger/issues/49) |
| No format binds an Artifact to its bytes | Define a typed item in the `evidence` array, shared by B and C | [#49](https://github.com/davidruzicka/ProblemForger/issues/49) |
| The receipt cannot hold evidence that the service looked up; adding it to the hashed request could turn a valid resubmission into an idempotency conflict | Store those records beside the request and outside its hash, with a journal record version change | [#49](https://github.com/davidruzicka/ProblemForger/issues/49) |
| `bootstrap_root` creates only the root goal and refuses C runs | Extend trusted setup to C and to protected requirements | [#50](https://github.com/davidruzicka/ProblemForger/issues/50) |
| A C run must name a policy identity, but the service does not compare it with a loaded policy | Compute and compare the identity | [#50](https://github.com/davidruzicka/ProblemForger/issues/50) |
| The public response has one reason code and does not name the missing check | Name required checks in the protected requirement's label, visible in B and C | [#51](https://github.com/davidruzicka/ProblemForger/issues/51) |
| A retry must link to the earlier attempt, but the request has no field for it | Define another typed item in the `evidence` array | [#51](https://github.com/davidruzicka/ProblemForger/issues/51) |
| Protected-anchor attempts and malformed changes share one reason code | Separate them in both B and C | [#51](https://github.com/davidruzicka/ProblemForger/issues/51) |

Refusing a graph change does not stop the worker from delivering a patch. Any harness action based on a refusal belongs to [P4](https://github.com/davidruzicka/ProblemForger/issues/5).
