import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ChallengeDifficulty } from "@/types";

const styles: Record<ChallengeDifficulty, string> = {
  Easy: "border-green-500/30 text-green-600 dark:text-green-400",
  Medium: "border-yellow-500/30 text-yellow-600 dark:text-yellow-400",
  Hard: "border-red-500/30 text-red-600 dark:text-red-400",
};

export function DifficultyBadge({
  difficulty,
}: {
  difficulty: ChallengeDifficulty;
}) {
  return (
    <Badge variant="outline" className={cn("text-xs", styles[difficulty])}>
      {difficulty}
    </Badge>
  );
}
