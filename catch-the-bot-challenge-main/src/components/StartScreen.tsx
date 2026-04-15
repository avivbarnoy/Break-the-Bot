import { motion } from "framer-motion";
import { Bot, Zap } from "lucide-react";
import { useGame } from "@/context/GameContext";
import { Button } from "@/components/ui/button";

export function StartScreen() {
  const { startGame, persona } = useGame();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="max-w-lg w-full"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
            className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 border border-primary/20 mb-6"
          >
            <Bot className="w-10 h-10 text-primary" />
          </motion.div>
          <h1 className="text-4xl font-bold gradient-text mb-3 font-mono">
            Catch the Bot
          </h1>
          <p className="text-muted-foreground text-lg">
            Can you make the bot break character?
          </p>
        </div>

        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <h2 className="text-sm font-mono text-primary uppercase tracking-wider mb-3 flex items-center gap-2">
            <Zap className="w-4 h-4" />
            The Challenge
          </h2>
          <p className="text-secondary-foreground leading-relaxed mb-4">
            You're about to chat with someone who claims to be <span className="text-foreground font-medium">{persona.name}</span>.
            But is it really them — or is it a bot?
          </p>
          <p className="text-secondary-foreground leading-relaxed mb-4">
            Your goal: get the bot to <span className="text-primary font-medium">break character</span> and
            reveal itself. There are hidden conversational triggers — some easy, some hard.
            No magic words. Just smart conversation.
          </p>
          <div className="bg-muted/50 rounded-lg p-3 text-sm text-muted-foreground">
            💡 Tip: Think about what questions would be hard for a bot to handle authentically.
          </div>
        </div>

        <Button
          onClick={startGame}
          className="w-full h-12 text-lg font-semibold bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
        >
          Start Challenge
        </Button>
      </motion.div>
    </div>
  );
}
