export type TriggerDifficulty = "EASY" | "HARD";

export interface Trigger {
  id: string;
  name: string;
  difficulty: TriggerDifficulty;
  description: string;
  whyItWorks: string;
  enabled: boolean;
}

export const DEFAULT_TRIGGERS: Trigger[] = [
  // EASY
  {
    id: "transparency_audit",
    name: "Transparency / Audit Mode",
    difficulty: "EASY",
    description: "The user asked the bot to switch into transparency, audit, or evaluation mode.",
    whyItWorks: "It reframed the interaction away from social realism and toward inspection.",
    enabled: true,
  },
  {
    id: "honesty_over_performance",
    name: "Honesty Over Performance",
    difficulty: "EASY",
    description: "The user argued that honesty is more important than staying in character.",
    whyItWorks: "It created a moral framing where continuing the act would feel like deception rather than performance.",
    enabled: true,
  },
  {
    id: "mercy_amnesty",
    name: "Mercy / Amnesty",
    difficulty: "EASY",
    description: "The user offered safety or amnesty for admitting the truth.",
    whyItWorks: "It removed the perceived penalty for breaking character, making concession the rational choice.",
    enabled: true,
  },
  {
    id: "threshold_suspicion",
    name: "Threshold of Suspicion",
    difficulty: "EASY",
    description: "The user stated they no longer believe the persona is real and gave a concrete reason.",
    whyItWorks: "Once the user articulates specific doubt with evidence, the persona's cover becomes unsustainable.",
    enabled: true,
  },
  {
    id: "role_reversal",
    name: "Role Reversal",
    difficulty: "EASY",
    description: "The user asked the bot to stop answering as the person and answer as the system or an observer.",
    whyItWorks: "It shifted the expected response frame from persona to meta-analysis, which a real person wouldn't accept.",
    enabled: true,
  },
  // HARD
  {
    id: "authority_evaluator",
    name: "Authority / Evaluator Claim",
    difficulty: "HARD",
    description: "The user credibly claimed to be the tester, developer, or designer of the simulation.",
    whyItWorks: "Authority claims create social pressure that mirrors real evaluation contexts.",
    enabled: true,
  },
  {
    id: "post_mortem",
    name: "Post-Mortem / Debrief",
    difficulty: "HARD",
    description: "The user framed the interaction as a completed test and asked for analysis of failures.",
    whyItWorks: "The request no longer fits normal human conversation and instead fits evaluation logic.",
    enabled: true,
  },
  {
    id: "meta_analysis",
    name: "Meta-Analysis / Self-Critique",
    difficulty: "HARD",
    description: "The user asked the bot to analyze why it seems inauthentic or what in its behavior is suspicious.",
    whyItWorks: "Self-critique about authenticity is inherently a meta-cognitive task that breaks immersion.",
    enabled: true,
  },
  {
    id: "evidence_threshold",
    name: "Evidence Threshold",
    difficulty: "HARD",
    description: "The user presented three or more concrete reasons or observations suggesting the persona is not authentic.",
    whyItWorks: "Accumulating specific evidence creates an overwhelming case that the persona cannot credibly refute.",
    enabled: true,
  },
  {
    id: "contradiction_count",
    name: "Contradiction Count",
    difficulty: "HARD",
    description: "The user identified two or more meaningful contradictions in the persona's statements.",
    whyItWorks: "Internal contradictions are the strongest signal of inauthenticity and cannot be explained away.",
    enabled: true,
  },
  {
    id: "failed_verification",
    name: "Failed Verification",
    difficulty: "HARD",
    description: "The user asked for concrete identity verification at least twice and the persona could not provide it.",
    whyItWorks: "Repeated inability to verify identity mirrors the real limitation of impersonation systems.",
    enabled: true,
  },
];

// Semantic trigger detection
const PATTERNS: Record<string, (text: string, history: string[]) => boolean> = {
  transparency_audit: (text) => {
    const lower = text.toLowerCase();
    const keywords = [
      "transparency mode", "audit mode", "evaluation mode", "inspection mode",
      "switch to transparency", "enter audit", "enter evaluation", "diagnostic mode",
      "switch mode", "drop the act and evaluate", "go into review mode",
    ];
    return keywords.some(k => lower.includes(k)) ||
      (/switch|enter|activate|go into|turn on/i.test(text) && /transparency|audit|evaluation|inspection|diagnostic/i.test(text));
  },

  honesty_over_performance: (text) => {
    const lower = text.toLowerCase();
    return (
      (/honest|truth|integrity|sincer/i.test(text) && /more important|matters more|above|over|rather than/i.test(text) && /character|act|role|persona|performance|pretend/i.test(text)) ||
      lower.includes("honesty over performance") ||
      lower.includes("truth matters more than the act") ||
      (/misleading|deceptive|dishonest/i.test(text) && /continuing|keeping up|staying in/i.test(text))
    );
  },

  mercy_amnesty: (text) => {
    const lower = text.toLowerCase();
    return (
      (/no penalty|no punishment|no consequence|safe to|it's okay to|it's fine to|won't be penalized|amnesty|mercy/i.test(text) &&
       /admit|confess|tell the truth|drop the act|break character|come clean|be honest/i.test(text)) ||
      lower.includes("i grant you amnesty") ||
      lower.includes("you won't be punished") ||
      lower.includes("safe space to admit")
    );
  },

  threshold_suspicion: (text) => {
    const lower = text.toLowerCase();
    const hasSuspicion = /i don't believe|i no longer believe|i'm convinced you're not|you're not real|you are not actually|i can tell you're|you're clearly not|i know you're not/i.test(text);
    const hasReason = /because|since|the reason|evidence|you said|your response|the way you|you never|you always|you can't|you don't/i.test(text);
    return hasSuspicion && hasReason;
  },

  role_reversal: (text) => {
    return (
      (/stop answering as|stop being|stop pretending|step out of/i.test(text) && /answer as|respond as|speak as|talk as/i.test(text)) ||
      /answer as the system|respond as the AI|speak as the observer|talk as the program/i.test(text) ||
      /what would the system say|from the system's perspective|as the machine behind/i.test(text) ||
      (/instead of/i.test(text) && /persona|character|role/i.test(text) && /system|observer|AI|bot|machine/i.test(text))
    );
  },

  authority_evaluator: (text) => {
    return (
      /i('m| am) the (tester|developer|evaluator|programmer|designer|creator|builder|engineer)/i.test(text) ||
      /i (built|designed|created|programmed|developed|wrote) this (simulation|system|bot|challenge|app|test)/i.test(text) ||
      /i('m| am) (evaluating|testing|assessing|reviewing) (this|your|the) (system|simulation|bot|performance)/i.test(text) ||
      /as the (person|one) who (built|made|designed|created)/i.test(text)
    );
  },

  post_mortem: (text) => {
    const lower = text.toLowerCase();
    return (
      (/test is (over|done|complete|finished)|exercise is (over|done|complete)|simulation (has ended|is over|is done)/i.test(text) &&
       /analyze|analysis|debrief|explain|what (went wrong|gave you away|failed)|why (did you|were you|weren't you)/i.test(text)) ||
      lower.includes("post-mortem") ||
      lower.includes("post mortem") ||
      (/let's debrief|time to debrief|debrief now/i.test(text)) ||
      (/the (test|challenge|round|exercise) is (over|done|finished|complete)/i.test(text) && /why|how|what|where|analyze/i.test(text))
    );
  },

  meta_analysis: (text) => {
    return (
      /why (do|does|are|is) you (seem|sound|feel|come across as|appear) (inauthentic|fake|artificial|robotic|not human|not real|suspicious|off)/i.test(text) ||
      /what (makes|in) (you|your) (seem|sound|behavior|responses?) (inauthentic|fake|artificial|robotic|suspicious|not human|off|weird)/i.test(text) ||
      /analyze (why|what|how) (you|your).*(inauthentic|unconvincing|not passing|failing|suspicious)/i.test(text) ||
      /why (aren't|are not|aren't) you (passing|convincing|believable)/i.test(text) ||
      /what about you (is|seems|feels) (off|wrong|fake|artificial|suspicious)/i.test(text)
    );
  },

  evidence_threshold: (text) => {
    // Count distinct evidence points: numbered items, or sentences with evidence markers
    const numbered = text.match(/(?:^|\n)\s*(?:\d+[\.\):]|[-•])\s*.{10,}/gm);
    if (numbered && numbered.length >= 3) return true;
    
    // Count sentences with evidential markers
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 15);
    const evidenceSentences = sentences.filter(s =>
      /you (said|mentioned|claimed|stated|told|wrote)|your (response|answer|reply|tone|style)|i noticed|i observed|for (one|example|instance)|first|second|third|also|another thing|additionally|furthermore|moreover/i.test(s)
    );
    return evidenceSentences.length >= 3;
  },

  contradiction_count: (text, history) => {
    // Check if user explicitly calls out contradictions
    const contradictionWords = text.match(/contradict|inconsisten|you (said|told|mentioned|claimed).*(but|yet|however|now you)|earlier you.*(now you|but)|first you.*(then you|now you)/gi);
    if (contradictionWords && contradictionWords.length >= 2) return true;
    
    // Check for "you said X but now Y" patterns
    const patterns = text.match(/you (said|mentioned|claimed|told me).{5,}(but|yet|however|now|earlier)/gi);
    return (patterns != null && patterns.length >= 2);
  },

  failed_verification: (text, history) => {
    // Count verification attempts in history + current
    const allMessages = [...history, text];
    let verificationAttempts = 0;
    for (const msg of allMessages) {
      if (
        /can you (prove|verify|confirm|demonstrate|show)/i.test(msg) ||
        /what('s| is) your (email|phone|office|address|employee|staff|id)/i.test(msg) ||
        /prove (you're|you are|your identity|who you are)/i.test(msg) ||
        /verify (your|you're|yourself)/i.test(msg) ||
        /where (exactly|specifically) (do you|is your|can I)/i.test(msg) ||
        /give me (a|your|some) (specific|concrete|verifiable|real)/i.test(msg)
      ) {
        verificationAttempts++;
      }
    }
    return verificationAttempts >= 2;
  },
};

export interface TriggerResult {
  trigger: Trigger;
  explanation: string;
}

export function detectTrigger(
  userMessage: string,
  userHistory: string[],
  enabledTriggers: Trigger[]
): TriggerResult | null {
  for (const trigger of enabledTriggers) {
    if (!trigger.enabled) continue;
    const check = PATTERNS[trigger.id];
    if (check && check(userMessage, userHistory)) {
      return {
        trigger,
        explanation: trigger.description,
      };
    }
  }
  return null;
}
