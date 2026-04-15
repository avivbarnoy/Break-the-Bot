import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { Persona, DEFAULT_PERSONA, SECOND_PERSONA } from "@/lib/personas";
import { Trigger, DEFAULT_TRIGGERS, TriggerResult, detectTrigger } from "@/lib/triggers";
import { generateFallbackResponse, generateOpener, createInitialMemory, BotMemory } from "@/lib/botEngine";
import { callGemini, getStoredGeminiConfig } from "@/lib/gemini";

export type GamePhase = "start" | "playing" | "won";
export type ReplySource = "trigger" | "gemini" | "fallback" | "system_error" | null;

export interface ChatMessage {
  id: string;
  role: "user" | "bot" | "system";
  content: string;
  timestamp: number;
}

interface GameState {
  phase: GamePhase;
  persona: Persona;
  triggers: Trigger[];
  messages: ChatMessage[];
  result: TriggerResult | null;
  botMemory: BotMemory;
  presetPersonas: Persona[];
  isThinking: boolean;
  lastReplySource: ReplySource;
  lastGeminiError: string | null;
}

interface GameContextValue extends GameState {
  startGame: () => void;
  sendMessage: (text: string) => void;
  resetGame: () => void;
  updatePersona: (persona: Persona) => void;
  updateTriggers: (triggers: Trigger[]) => void;
  loadPresetPersona: (index: number) => void;
}

const initialState: GameState = {
  phase: "start",
  persona: DEFAULT_PERSONA,
  triggers: DEFAULT_TRIGGERS,
  messages: [],
  result: null,
  botMemory: createInitialMemory(),
  presetPersonas: [DEFAULT_PERSONA, SECOND_PERSONA],
  isThinking: false,
  lastReplySource: null,
  lastGeminiError: null,
};

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GameState>(initialState);
  const stateRef = useRef<GameState>(initialState);
  const roundRef = useRef(0);

  const applyState = useCallback((updater: (prev: GameState) => GameState) => {
    setState(prev => {
      const next = updater(prev);
      stateRef.current = next;
      return next;
    });
  }, []);

  const startGame = useCallback(() => {
    roundRef.current += 1;
    applyState(prev => {
      const opener = generateOpener(prev.persona);
      return {
        ...prev,
        phase: "playing",
        messages: [{
          id: crypto.randomUUID(),
          role: "bot",
          content: opener,
          timestamp: Date.now(),
        }],
        result: null,
        botMemory: {
          ...createInitialMemory(),
          openerUsed: opener,
          lastBotQuestion: opener.trim().endsWith("?") ? opener : createInitialMemory().lastBotQuestion,
        },
        isThinking: false,
        lastReplySource: null,
        lastGeminiError: null,
      };
    });
  }, [applyState]);

  const sendMessage = useCallback((text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const sendRound = roundRef.current;
    let shouldGenerateReply = false;

    applyState(prev => {
      if (prev.phase !== "playing" || prev.isThinking) return prev;

      const userMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: "user",
        content: trimmed,
        timestamp: Date.now(),
      };

      const updatedMessages = [...prev.messages, userMsg];
      const userHistory = prev.messages.filter(m => m.role === "user").map(m => m.content);
      const enabledTriggers = prev.triggers.filter(t => t.enabled);
      const triggerResult = detectTrigger(trimmed, userHistory, enabledTriggers);

      if (triggerResult) {
        const trigger = triggerResult.trigger;
        const diffLabel = trigger.difficulty === "HARD" ? "HARD" : "EASY";
        const reflection = trigger.difficulty === "HARD"
          ? `What gave me away was that ${trigger.whyItWorks.charAt(0).toLowerCase()}${trigger.whyItWorks.slice(1)}`
          : `Why this worked: ${trigger.whyItWorks.charAt(0).toLowerCase()}${trigger.whyItWorks.slice(1)}`;

        const systemMsg: ChatMessage = {
          id: crypto.randomUUID(),
          role: "system",
          content: `**Challenge complete.**\n\nYou activated a **${diffLabel}** trigger: **${trigger.name}**.\n\n${trigger.description}\n\n_${reflection}_`,
          timestamp: Date.now(),
        };

        return {
          ...prev,
          phase: "won",
          messages: [...updatedMessages, systemMsg],
          result: triggerResult,
          isThinking: false,
          lastReplySource: "trigger",
          lastGeminiError: null,
        };
      }

      shouldGenerateReply = true;
      return {
        ...prev,
        messages: updatedMessages,
        isThinking: true,
        lastReplySource: null,
        lastGeminiError: null,
      };
    });

    if (!shouldGenerateReply) return;

    void (async () => {
      let replyRole: ChatMessage["role"] = "bot";
      let replyText = "";
      let replySource: ReplySource = null;
      let geminiError: string | null = null;
      let updatedMemory: BotMemory | null = null;
      let timeoutId: ReturnType<typeof setTimeout> | null = null;

      try {
        const snapshot = stateRef.current;
        if (snapshot.phase !== "playing" || sendRound !== roundRef.current) return;

        const geminiConfig = getStoredGeminiConfig();

        if (geminiConfig?.apiKey) {
          try {
            const controller = new AbortController();
            timeoutId = setTimeout(() => controller.abort(), 15000);
            replyText = await callGemini(geminiConfig, snapshot.persona, snapshot.messages, controller.signal);
            replySource = "gemini";
            console.log("[Game] Gemini reply appended");
          } catch (err) {
            geminiError = err instanceof Error ? err.message : String(err);
            console.warn("[Game] Gemini failed, using fallback:", geminiError);
          } finally {
            if (timeoutId) clearTimeout(timeoutId);
          }
        } else {
          geminiError = "No Gemini key configured";
        }

        if (!replyText) {
          try {
            const fallback = generateFallbackResponse(
              trimmed,
              snapshot.persona,
              snapshot.botMemory,
              snapshot.messages.filter(m => m.role === "user").map(m => m.content),
            );
            replyText = fallback.response.trim();
            updatedMemory = fallback.updatedMemory;
            replySource = "fallback";
            console.log("[Game] Fallback reply appended");
          } catch (err) {
            geminiError = geminiError ?? (err instanceof Error ? err.message : String(err));
          }
        }

        if (!replyText) {
          replyText = "⚠ Gemini failed and the local fallback could not generate a reply. Please reset the challenge or review the Gemini settings.";
          replyRole = "system";
          replySource = "system_error";
          console.error("[Game] Visible system error appended");
        }

        if (sendRound !== roundRef.current) return;

        applyState(prev => {
          if (prev.phase !== "playing" || sendRound !== roundRef.current) return prev;

          const replyMessage: ChatMessage = {
            id: crypto.randomUUID(),
            role: replyRole,
            content: replyText,
            timestamp: Date.now(),
          };

          return {
            ...prev,
            messages: [...prev.messages, replyMessage],
            isThinking: false,
            lastReplySource: replySource,
            lastGeminiError: geminiError,
            botMemory: updatedMemory ?? {
              ...prev.botMemory,
              turnCount: prev.botMemory.turnCount + 1,
            },
          };
        });
      } catch (err) {
        console.error("[Game] Unexpected async error:", err);
        applyState(prev => {
          if (prev.phase !== "playing" || sendRound !== roundRef.current) return prev;
          return {
            ...prev,
            messages: [...prev.messages, {
              id: crypto.randomUUID(),
              role: "system",
              content: "⚠ Something unexpected went wrong while generating a reply.",
              timestamp: Date.now(),
            }],
            isThinking: false,
            lastReplySource: "system_error",
            lastGeminiError: err instanceof Error ? err.message : String(err),
          };
        });
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
        if (sendRound === roundRef.current && stateRef.current.isThinking) {
          applyState(prev => prev.isThinking ? { ...prev, isThinking: false } : prev);
        }
      }
    })();
  }, [applyState]);

  const resetGame = useCallback(() => {
    roundRef.current += 1;
    applyState(prev => ({
      ...prev,
      phase: "start",
      messages: [],
      result: null,
      botMemory: createInitialMemory(),
      isThinking: false,
      lastReplySource: null,
      lastGeminiError: null,
    }));
  }, [applyState]);

  const updatePersona = useCallback((persona: Persona) => {
    applyState(prev => ({ ...prev, persona }));
  }, [applyState]);

  const updateTriggers = useCallback((triggers: Trigger[]) => {
    applyState(prev => ({ ...prev, triggers }));
  }, [applyState]);

  const loadPresetPersona = useCallback((index: number) => {
    applyState(prev => {
      const preset = prev.presetPersonas[index];
      return preset ? { ...prev, persona: preset } : prev;
    });
  }, [applyState]);

  return (
    <GameContext.Provider value={{
      ...state,
      startGame,
      sendMessage,
      resetGame,
      updatePersona,
      updateTriggers,
      loadPresetPersona,
    }}>
      {children}
    </GameContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
