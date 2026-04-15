import { motion } from "framer-motion";
import { Trophy, RotateCcw, Sparkles } from "lucide-react";
import { useGame } from "@/context/GameContext";
import { Button } from "@/components/ui/button";

export function ResultCard() {
  const { result, resetGame } = useGame();
  if (!result) return null;

  const { trigger } = result;
  const isHard = trigger.difficulty === "HARD";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="border-t border-border p-4"
    >
      <div className={`rounded-xl p-5 border ${isHard ? "bg-warning/5 border-warning/20" : "bg-primary/5 border-primary/20"}`}>
        <div className="flex items-center gap-2 mb-3">
          {isHard ? (
            <Sparkles className="w-5 h-5 text-warning" />
          ) : (
            <Trophy className="w-5 h-5 text-primary" />
          )}
          <span className={`text-sm font-mono font-semibold uppercase tracking-wider ${isHard ? "text-warning" : "text-primary"}`}>
            {trigger.difficulty} Trigger
          </span>
        </div>

        <h3 className="text-lg font-semibold text-foreground mb-2">{trigger.name}</h3>
        <p className="text-sm text-secondary-foreground mb-2">{trigger.description}</p>
        <p className="text-sm text-muted-foreground italic">{trigger.whyItWorks}</p>

        <div className="flex gap-2 mt-4">
          <Button onClick={resetGame} variant="outline" className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Play Again
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
