# Vision

## Problem

Long-running AI-agent execution is variable and difficult to audit. Intent, assumptions, intermediate conclusions, dependencies, and verification can remain implicit inside model context. A plausible-looking trajectory may therefore drift while still appearing coherent.

ProblemForger explores an external control boundary:

- the agent proposes work and graph mutations;
- an external system owns authoritative problem state;
- important claims become explicit nodes/edges/evidence;
- transitions are governed;
- uncertainty is measured rather than hidden;
- model choice can later become a per-node decision.

## Core idea

The problem graph represents evolving problem state, including goals, requirements, tasks, artifacts, evidence, dependencies, provenance, and verification state. It is separate from the harness control-flow graph.

Different model runs may take different trajectories. They need not produce identical reasoning. The system instead asks whether the resulting graph mutations are justified and whether global anchors remain satisfied.

## Conditional product direction

If examination confirms ProblemForger's reliability/governance premise, a possible later direction is a problem-oriented researcher, decomposer, planner, and orchestrator. Its primary user-facing state would be the semantic Problem and its intended outcomes, potentially spanning several projects/resources. Agents, sessions, and harnesses would remain replaceable execution mechanisms; users would follow analysis, decomposition, evidence, blockers, and progress rather than individual sessions.

This is conditional direction, not a current capability or approved product pivot. The current PoC remains focused on evaluating the harness-neutral reliability layer; P6 alone does not validate cross-project orchestration. See the [conditional plan](../PLAN.md#conditional-problem-oriented-direction).

## Initial research questions

1. Does explicit problem-state representation reduce undetected error propagation?
2. Does mutation governance improve reliability beyond graph decomposition alone?
3. Can narrow node/edge verdicts be calibrated better than whole-session self-evaluation?
4. Can calibrated node-level success estimates support cheaper model routing without materially reducing task success?
5. Are effects portable across more than one agent harness?

## Possible follow-up experiments

Each candidate would need its own frozen study design and manifest, separate
from the [P6-AC pilot](evaluation.md#p6-practical-pilot).

- **Compare with an adaptive harness workflow.** Use a harness-native workflow
  that can revise its plan when dependencies or check results change. Run that
  workflow with and without ProblemForger, using the same acceptance tests,
  worker, tools, and budget for software tasks. Measure verified success,
  recurring failures, and cost to see whether external graph state and
  governance add value.
- **Test deterministic operations on bounded tasks.** Where inputs and checks
  are well defined, compare worker-written scripts, scripts using shared
  primitives, and a worker selecting and parameterizing a deterministic
  operation. Use the same independent evaluator to compare verified success,
  retries, and cost across arms. Follow the existing
  [verification rules](verification.md#spec-verification-evidence-trust) for
  evidence used by the governor. [FWSP](https://arxiv.org/abs/2611.34612v3)
  motivates this comparison through weight editing.
- **Use verified experience to prevent recurring failures.** Graph replay
  reconstructs a past run from its durable journal. A later run could use
  advisory lessons drawn from that history and check their applicability to
  its own requirements and artifacts. Start with the
  [experience retrieval comparison](future.md#experience-guided-graph-execution).
  If lessons transfer to unseen related tasks, test versioned subgraphs with
  explicit applicability conditions and checks before admitting them for reuse.
  [Skill-Pro](https://arxiv.org/abs/2602.01869v3) is a precedent for reusable
  procedures.
- **Test where guidance helps.** If retrieval helps, compare guidance given at
  the start of a run with the same lesson delivered near the earliest graph
  decision that evidence suggests contributed to a recurring failure. Measure
  verified success, recurring failures, and regressions at matched budgets.
  [FrontierSD](https://arxiv.org/abs/2611.40408v2) motivates testing where to
  intervene. This study would give guidance during execution with fixed model
  weights.

## Positioning

ProblemForger is a research prototype and reliability layer, not a replacement for Claude Code, HarnessX, or other agent harnesses.

Avoid claims such as "solves nondeterminism", "first", "novel architecture", or "makes agents reliable" unless supported by evidence and a completed novelty review.
