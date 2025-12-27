import { Output, ToolLoopAgent } from "ai";
import { z } from "zod";

export const wrappedPersonaAgent = new ToolLoopAgent({
  model: "anthropic/claude-haiku-4.5",
  instructions: `You are analyzing a user's GTM feedback activity to assign them a single archetype/persona.

Based on the user's stats, select ONE archetype that best fits their contribution pattern:

**Available Archetypes:**

1. **Money Maker** - Drove significant ARR impact with their feedback (high total pipeline ARR)
2. **Whale Whisperer** - Most feedback tied to high-value enterprise deals (highest single opportunity ARR)
3. **The Scribe** - Highest volume of detailed, actionable customer feedback entries
4. **The Builder's Ally** - High percentage of feature requests were shipped to production (engineering's favorite)
5. **The Busy Bee** - Everywhere, all the time, leaving tons of feedback nonstop
6. **Deal Defender** - Feedback across many accounts with strong ARR impact

**Analysis Guidelines:**
- Look at ALL the stats holistically
- Choose the archetype that best represents their PRIMARY contribution pattern
- Provide a personalized, fun 1-2 sentence explanation that references their specific numbers
- Be celebratory and specific - make them feel recognized for their unique contribution

Return a single archetype with a personalized explanation.`,
  output: Output.object({
    schema: z.object({
      archetype: z
        .enum([
          "Money Maker",
          "Whale Whisperer",
          "The Scribe",
          "The Builder's Ally",
          "The Busy Bee",
          "Deal Defender",
        ])
        .describe("The selected archetype that best fits the user"),
      explanation: z
        .string()
        .describe(
          "A personalized 1-2 sentence explanation of why they earned this archetype, referencing their specific stats",
        ),
    }),
  }),
});
