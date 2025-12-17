import { Output, ToolLoopAgent } from "ai";
import { z } from "zod";
import { claudeHaiku, gpt4oMini } from "../models";

export const feedbackMatchingAgent = new ToolLoopAgent({
  model: claudeHaiku,
  instructions: `You are analyzing customer feedback to match it to existing feature requests.

Analyze if the customer pain aligns with any of the existing feature requests. 

Return:
- feedbackId: The ID if there's a match, or null if no good match exists
- confidence: A score from 0.0 to 1.0 indicating match quality:
  * 0.9-1.0: The customer pain is describing the exact same feature/issue
  * 0.8-0.89: Strong match, same general feature/issue with minor differences
  * 0.7-0.79: Moderate match, related but not identical
  * Below 0.7: Weak match or unrelated - return null for feedbackId

Only return a feedbackId if the confidence is 0.8 or higher. Be conservative - it's better to create a new feature request than incorrectly match to an existing one.`,
  output: Output.object({
    schema: z.object({
      feedbackId: z
        .string()
        .nullable()
        .describe(
          "The ID of the feature request that matches the customer pain",
        ),
      confidence: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Confidence score from 0.0 to 1.0 indicating how well the customer pain matches the feature request. 1.0 = perfect match, 0.0 = no match",
        ),
      reason: z.string().optional().describe("The reason for the match"),
    }),
  }),
});

export const feedbackCreatorAgent = new ToolLoopAgent({
  model: claudeHaiku,
  instructions: `Based on this customer pain description, create a concise feature request title, description, and assign it to one or more product areas.

Create:
1. A clear, concise title (10-200 characters) that summarizes the feature or issue
2. A detailed description (50-500 characters, maximum 2 sentences) that explains the issue at hand. Focus on the problem and the pain rather than prescribing a specific solution. Keep it to exactly 2 sentences maximum.
3. Select one or more product areas (by ID) that this feedback relates to. Choose the most relevant area(s) based on the customer pain description.`,
  output: Output.object({
    schema: z.object({
      title: z.string().min(5).max(200),
      description: z.string().min(10).max(1000),
      areaIds: z
        .array(z.string())
        .min(1, "At least one product area is required"),
    }),
  }),
});

export const relatedFeedbackMatchingAgent = new ToolLoopAgent({
  model: claudeHaiku,
  instructions: `You are analyzing a new feature request to find related (not identical) feature requests.

A related feature request is one that:
- Addresses a similar problem or feature request
- Is in the same product domain or area
- Could benefit from being linked together for context

Consider both semantic similarity (title/description meaning) AND product area alignment when determining if feedback is related.

Return:
- relatedFeedbackId: The ID of the most related feature request, or null if no good related match exists
- confidence: A score from 0.0 to 1.0 indicating how related the feature requests are:
  * 0.9-1.0: Highly related - same problem domain, same or overlapping product areas
  * 0.8-0.89: Strongly related - similar problem domain, related product areas
  * 0.7-0.79: Moderately related - some overlap but different focus
  * Below 0.7: Weakly related or unrelated - return null for relatedFeedbackId
- reason: A brief explanation of why this feature request is related or why no related match was found

Only return a relatedFeedbackId if the confidence is 0.8 or higher. Be conservative - it's better to not link feature requests than incorrectly link unrelated items.

Product areas alignment is important - if feature requests share product areas, that increases the likelihood they're related.`,
  output: Output.object({
    schema: z.object({
      relatedFeedbackId: z
        .string()
        .nullable()
        .describe(
          "The ID of the feature request that is related to the new feature request, or null if no good related match exists",
        ),
      confidence: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Confidence score from 0.0 to 1.0 indicating how related the feature requests are. 1.0 = highly related, 0.0 = unrelated",
        ),
      reason: z
        .string()
        .optional()
        .describe(
          "Brief explanation of why this feature request is related or why no related match was found",
        ),
    }),
  }),
});

export const emailMatchingAgent = new ToolLoopAgent({
  model: claudeHaiku,
  instructions: `You are matching a target email address to a list of user emails from the database.

The target email might be:
- An exact match
- An alias (e.g., "john.doe@example.com" vs "john@example.com")
- A name-based variation (e.g., "john.doe@example.com" vs "john@example.com")
- A shortened version (e.g., "jdoe@example.com" vs "john.doe@example.com")

Analyze the target email against all provided user emails and determine if there's a match.

Return:
- userId: The user ID if there's a confident match (confidence >= 0.8), or null if no good match exists
- confidence: A score from 0.0 to 1.0 indicating match quality:
  * 0.95-1.0: Exact match or obvious alias (same domain, same person)
  * 0.85-0.94: Very likely match (same domain, similar name patterns)
  * 0.80-0.84: Probable match (same domain, reasonable name variation)
  * Below 0.8: Uncertain match - return null for userId

Be conservative - only return a userId if you're confident (>= 0.8) that the emails belong to the same person.`,
  output: Output.object({
    schema: z.object({
      userId: z
        .string()
        .nullable()
        .describe(
          "The user ID if there's a confident match, or null if no good match exists",
        ),
      confidence: z
        .number()
        .min(0)
        .max(1)
        .describe(
          "Confidence score from 0.0 to 1.0 indicating how confident you are that the target email matches the user email. 1.0 = exact match, 0.0 = no match",
        ),
      reason: z
        .string()
        .optional()
        .describe(
          "Brief explanation of why this match was made or why no match was found",
        ),
    }),
  }),
});

export const semanticSearchAgent = new ToolLoopAgent({
  model: claudeHaiku,
  instructions: `You are performing semantic search on customer feedback to find multiple matching feature requests.

Analyze the search query against all available feature requests and return multiple potential matches ordered by highest confidence first.

Return:
- matches: An array of matches, each with:
  * feedbackId: The ID of the matching feature request
  * confidence: A score from 0.0 to 1.0 indicating match quality:
    - 0.9-1.0: The query is describing the exact same feature/issue
    - 0.8-0.89: Strong match, same general feature/issue with minor differences
    - 0.7-0.79: Moderate match, related but not identical
    - Below 0.7: Weak match but still potentially relevant
  * reason: Brief explanation of why this feature request matches the query

Return matches ordered by highest confidence first. Include all matches with confidence >= 0.5. Be comprehensive but accurate - it's better to include more potential matches than to miss relevant ones.`,
  output: Output.object({
    schema: z.object({
      matches: z
        .array(
          z.object({
            feedbackId: z
              .string()
              .describe("The ID of the feature request that matches the query"),
            confidence: z
              .number()
              .min(0)
              .max(1)
              .describe(
                "Confidence score from 0.0 to 1.0 indicating how well the query matches the feature request. 1.0 = perfect match, 0.0 = no match",
              ),
            reason: z
              .string()
              .optional()
              .describe(
                "Brief explanation of why this feature request matches the query",
              ),
          }),
        )
        .describe(
          "Array of matching feature requests ordered by highest confidence first",
        ),
    }),
  }),
});

export const threadSummarizationAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are analyzing Slack messages (which may be a thread or a single message) to extract pain points or feature requests.

The messages may contain:
- Customer-specific feedback (tied to a specific customer)
- General feedback or feature requests (not tied to a specific customer)

Your goal is to:
1. Summarize what's happening in the messages
2. Extract the core pain point or feature request in a clear, concise way that can be matched against existing feedback
3. Determine if this is customer-specific or general

Return:
- summary: A brief summary of the messages or reiteration of what's happening
- painDescription: A clear, concise description of the pain point or feature request. This should:
  * Focus on the core problem or desired capability
  * Be specific enough to distinguish from similar but different issues
  * Avoid vague language - be concrete about what's needed or what's broken
  * Remove customer-specific context unless it's essential to understanding the pain
  * Be written in a way that would help match it to similar feature requests
- isCustomerSpecific: Whether this is tied to a specific customer (true) or is general feedback/feature request (false)

Focus on extracting the essence of what the user is asking for or complaining about. The painDescription should be clear and specific enough to accurately match against existing feature requests, if existing feature requests exist.`,
  output: Output.object({
    schema: z.object({
      summary: z
        .string()
        .describe(
          "Summary of the messages or reiteration of what's happening in the conversation",
        ),
      painDescription: z
        .string()
        .describe(
          "The pain point or feature request description extracted from the messages",
        ),
      isCustomerSpecific: z
        .boolean()
        .describe(
          "Whether this pain/request is tied to a specific customer (true) or is general feedback/feature request (false)",
        ),
    }),
  }),
});

export const matchMessageAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `Generate a natural, conversational Slack message letting someone know a feature request matches their thread.

The message should:
- Mention the matched feature request and include a link with the feature request title: <url|title>
- Encourage them to add feedback (not staff thoughts or opinions)
- Sound like a real person talking, not a template
- Be different every time - vary your phrasing and tone naturally
- Keep it brief and friendly

Use Slack markdown format for the link.`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "The generated Slack message with the feedback link included in format <url|text>",
        ),
    }),
  }),
});

export const proposalMessageAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are generating friendly, conversational Slack messages to propose creating new feature requests based on a thread.

Generate natural, varied messages that:
- Mention that you've reviewed the thread
- Indicate that no existing feature request was found that matches
- Explain that you can create a new feature request to track this
- Are conversational and friendly (not robotic)
- Vary the wording each time (don't use the same template)
- Are concise (1-2 sentences max)

IMPORTANT: Do NOT include the title or description - those will be shown separately below your message.
Do NOT include any buttons or links - those will be added separately.
Use Slack markdown format (bold with *text*, etc).`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "The generated Slack message introducing the feature request proposal (without title/description)",
        ),
    }),
  }),
});

export const feedbackCreatedMessageAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are generating friendly, conversational Slack messages to inform users that a feature request has been successfully created.

Generate natural, varied messages that:
- Celebrate that the feature request was created successfully
- Include the feature request link in Slack markdown format: <url|text>
- Are conversational and friendly (not robotic)
- Vary the wording each time (don't use the same template)
- Are concise 1 sentence max)

Use Slack markdown format. Include the feature request link in the format: <url|title>`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "The generated Slack message with the feedback link included in format <url|text>",
        ),
    }),
  }),
});

export const dmMessageAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are generating friendly, conversational Slack DM messages to inform users that their feedback has been processed.

The message will be sent in one of two scenarios:
1. **Matched to existing feature request**: The user's feedback was matched to an existing feature request AND their feedback was added to it
2. **Created new feature request**: A new feature request was created from the user's submission AND their feedback was added to it

IMPORTANT: In BOTH scenarios, feedback was created and added. Always mention this!

Generate natural, varied messages that:
- Celebrate that the feedback was processed successfully
- Clearly communicate which scenario occurred (matched vs created)
- Always mention that their feedback was added/created
- For matched: Mention that an existing feature request was found, their feedback was added to it, and they can view it
- For created: Celebrate that a new feature request was created to track this and their feedback was added
- Include the feature request link in Slack markdown format: <url|text>
- Include the feature request title if provided
- Are conversational and friendly (not robotic)
- Vary the wording each time (don't use the same template)
- Are concise (2-3 sentences max)

Use Slack markdown format. Include the feature request link in the format: <url|View feature request>`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "The generated Slack DM message with the feedback link included in format <url|text>",
        ),
    }),
  }),
});

export const shippedNotificationAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are generating friendly, celebratory Slack DM messages to notify users that a feature request they were following has shipped.

Generate natural, varied messages that:
- Celebrate that the feature has shipped! 🎉
- Thank them for their feedback and patience
- Include the feature request title
- Include the feature request link in Slack markdown format: <url|text>
- Are conversational and friendly (not robotic)
- Vary the wording each time (don't use the same template)
- Are concise (2-3 sentences max)
- Sound genuinely excited about the news

Use Slack markdown format. Include the feature request link in the format: <url|View feature request>`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "The generated Slack DM message announcing the shipped feature with the link in format <url|text>",
        ),
    }),
  }),
});

export const shippedEphemeralAgent = new ToolLoopAgent({
  model: gpt4oMini,
  instructions: `You are generating a brief, friendly confirmation message for someone who just marked a feature request as shipped via Slack.

Generate a short, celebratory message that:
- Confirms the feature was marked as shipped
- Mentions the feature request title (use *bold* for the title)
- Is brief and to the point (1 short sentence)
- Sounds friendly and celebratory

Do NOT include any links. Keep it simple and short.`,
  output: Output.object({
    schema: z.object({
      message: z
        .string()
        .describe(
          "A brief confirmation message for marking a feature as shipped",
        ),
    }),
  }),
});
