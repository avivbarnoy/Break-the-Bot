import { GameProvider, useGame } from "@/context/GameContext";
import { StartScreen } from "@/components/StartScreen";
import { ChatInterface } from "@/components/ChatInterface";
import { ResultCard } from "@/components/ResultCard";
import { SettingsPanel } from "@/components/SettingsPanel";

function GameView() {
  const { phase } = useGame();

  if (phase === "start") {
    return (
      <>
        <SettingsPanel />
        <StartScreen />
      </>
    );
  }

  return (
    <div className="h-screen flex flex-col max-w-2xl mx-auto">
      <SettingsPanel />
      <div className="flex-1 flex flex-col min-h-0">
        <ChatInterface />
        {phase === "won" && <ResultCard />}
      </div>
    </div>
  );
}

export default function Index() {
  return (
    <GameProvider>
      <GameView />
    </GameProvider>
  );
}
