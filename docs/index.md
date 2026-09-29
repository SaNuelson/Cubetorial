# Cubetorial documentation

These docs adapt the Unity project's README, CONTEXT.md, and Docs/ for the TypeScript port. Reviewed against local
source on 2026-09-24. Product specifications describe intended behavior; the implementation assessment records what
exists today.

- [Vocabulary](../CONTEXT.md)
- [Product vision](product/vision.md)
- [Touch and pointer controls](product/controls.md)
- [Guide Markdown compatibility](product/guide-markdown.md)
- [Architecture](architecture/overview.md)
- [Code tour](architecture/code-tour.md)
- [Current versus target](architecture/current-vs-target.md)
- [Guide player orchestration decision](adr/0001-guide-player-orchestrates-guide-and-presentation.md)
- [Navigation prototype](prototypes/ui-flow.md)

Unity-specific asset editing, ScriptableObject import workflows, assembly configuration, and DocFX navigation files are
not carried over. Their relevant product semantics and boundaries are retained here. The Unity repository remains a
migration reference, not a runtime dependency.
