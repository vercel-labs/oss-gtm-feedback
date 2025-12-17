import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

interface PersonaCardProps {
  archetype: string;
  explanation: string;
}

const archetypeEmojis: Record<string, string> = {
  "Money Maker": "💸",
  "Whale Whisperer": "🐋",
  "The Scribe": "📜",
  "The Builder's Ally": "🛠️",
  "The Busy Bee": "🐝",
  "Deal Defender": "🛡️",
};

export function PersonaCard({ archetype, explanation }: PersonaCardProps) {
  const emoji = archetypeEmojis[archetype] || "🏆";

  return (
    <div className="rounded-xl bg-gradient-to-br from-[#b22222] via-[#ff0000] to-[#006400] p-[1px]">
      <Card className="border-0">
        <CardHeader>
          <div className="flex items-center gap-2">
            <span className="text-2xl">{emoji}</span>
            <div>
              <CardTitle className="text-2xl">{archetype}</CardTitle>
            </div>
          </div>
          <CardDescription className="mt-3 text-base">
            {explanation}
          </CardDescription>
        </CardHeader>
      </Card>
    </div>
  );
}
