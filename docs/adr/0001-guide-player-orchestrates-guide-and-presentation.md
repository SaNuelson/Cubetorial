# Guide player orchestrates guide and presentation

Carried forward from Unity ADR 0001 and implemented through the guide compiler/controller and shared puzzle session.

Guides are authored content and puzzle presentation owns visualization. Keep the guide player as a separate application coordinator: guide data uses its own symbolic puzzle references, presentation depends on the puzzle model, and the player resolves those references and calls model/presentation APIs. This keeps guides portable and presentation reusable by sandbox, at the cost of an explicit translation and sequencing layer.
