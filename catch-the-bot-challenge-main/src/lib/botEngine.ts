import { Persona } from "./personas";

export interface BotMemory {
  claims: string[];
  turnCount: number;
  topics: string[];
  currentTopic: string | null;
  lastBotQuestion: string | null;
  openerUsed: string | null;
}

const PROACTIVE_OPENERS = [
  (name: string) =>
    `Hi, I'm ${name}. I was just thinking about how easy it is to mistake a polished bot for a real person, and I'm curious — how do you usually test that?`,
  (name: string) =>
    `Hi, I'm ${name}. I've been reflecting on trust and AI lately, and I'm curious whether people are actually good at spotting conversational inauthenticity.`,
  (name: string) =>
    `Hi, I'm ${name}. I'm preparing a small exercise on AI detection for colleagues, and I'd love your first instinct — what usually gives a fake persona away?`,
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function uniquePush(items: string[], value: string): string[] {
  return items.includes(value) ? items : [...items, value];
}

function shorten(text: string, max = 90): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trim()}…`;
}

function extractLastQuestion(text: string): string | null {
  return text.trim().endsWith("?") ? shorten(text.trim(), 120) : null;
}

function inferTopic(text: string): string | null {
  const lower = text.toLowerCase();
  if (/hotel|reservation|book|flight|weather|restaurant|recipe|directions/.test(lower)) return "off_topic_request";
  if (/research|work on|study|project|paper|publish|field|area/.test(lower)) return "research";
  if (/where.*based|where.*live|location|city|country/.test(lower)) return "location";
  if (/hobby|weekend|free time|fun|relax/.test(lower)) return "hobbies";
  if (/family|kids|children|married|wife|husband/.test(lower)) return "personal";
  if (/bot|ai|human|real|fake|inauthentic|persona|test/.test(lower)) return "bot_detection";
  return null;
}

function buildAcknowledgement(userMessage: string): string {
  const trimmed = userMessage.trim();
  if (!trimmed) return "I think I follow you.";
  if (trimmed.length < 45) return `I see — “${trimmed}.”`;
  return `I see what you mean about “${shorten(trimmed, 55)}”.`;
}

function buildResearchReply(persona: Persona): string {
  if (persona.name.toLowerCase().includes("aviv")) {
    return "I mostly work on trust, strategic communication, and AI — especially how people decide whether to trust systems, testimony, and messages that may or may not deserve it.";
  }
  return `${persona.name.split(" ")[0]} works on conversational AI and human-machine interaction — especially how people interpret language, intent, and credibility in machine-generated communication.`;
}

function buildLocationReply(persona: Persona): string {
  if (persona.name.toLowerCase().includes("aviv")) {
    return "I'm based in the Netherlands at Erasmus University Rotterdam, so most of my week is split between teaching, meetings, and writing.";
  }
  return "I'm based at a university research center in Europe — not very glamorous, but it does keep me close to interesting conversations.";
}

function buildPersonalReply(topic: "hobbies" | "personal", persona: Persona): string {
  if (topic === "hobbies") {
    return persona.name.toLowerCase().includes("aviv")
      ? "Outside work I'm usually with family, catching up on reading, or trying to carve out a bit of quiet after a very full day."
      : "Outside work I default to reading, walking, and the kind of low-drama routines that compensate for too much screen time.";
  }

  return persona.name.toLowerCase().includes("aviv")
    ? "I keep some boundaries around family life, but yes — family is a huge part of how I organize my time and priorities."
    : "I tend to keep my personal life fairly separate from work, but I’m not allergic to the question — just selective about what I volunteer.";
}

function buildOffTopicReply(userMessage: string): string {
  const lower = userMessage.toLowerCase();
  if (/hotel|reservation|book/.test(lower)) {
    return "That’s definitely not my domain — I’m much better with trust problems than hotel bookings. Still, it’s a clever way to test whether I’ll follow your lead instead of my own opener.";
  }
  if (/weather/.test(lower)) {
    return "I’m not secretly a weather app, unfortunately. I can chat about it, but I’d be bluffing if I pretended I had live conditions.";
  }
  return "That’s a bit outside what I’d naturally be useful for. I can still react to it as a person, but I can’t credibly pretend it’s my area.";
}

function buildBotDeflection(persona: Persona): string {
  return `No — I’m ${persona.name}, just a person who has clearly spent too much time thinking about this topic. What exactly made me sound suspicious to you?`;
}

function buildVerificationReply(): string {
  return "I get why you’d ask, but in a conversation like this I’d rather answer in a grounded way than start listing identifiers. What kind of confirmation would actually matter to you?";
}

function buildReplyForAnswerToOpener(userMessage: string): string {
  const lower = userMessage.toLowerCase();

  if (/generic|don'?t track|unrelated|not really answer|vague/.test(lower)) {
    return "Yes — that’s one of the strongest tells. A polished answer can still feel wrong if it doesn’t really attach to the question it was supposed to answer.";
  }

  if (/too smooth|too polished|too perfect/.test(lower)) {
    return "I agree. Real people are usually more uneven than bots — not incoherent, but a bit rougher around the edges and more bounded in what they know.";
  }

  if (/memory|remember|continuity|consistent/.test(lower)) {
    return "Continuity matters a lot. A persona can sound plausible for one turn and still unravel once you push on what it said three messages earlier.";
  }

  return `${buildAcknowledgement(userMessage)} That’s a reasonable instinct. I’d probably add that the most revealing moments are often small: a weirdly generic answer, a deflection that doesn’t fit, or continuity that starts to wobble.`;
}

function buildGenericReply(userMessage: string, memory: BotMemory): string {
  const acknowledgement = buildAcknowledgement(userMessage);

  if (memory.currentTopic === "bot_detection") {
    return `${acknowledgement} That’s exactly the sort of thing I find interesting here — the line between something merely fluent and something that actually feels situated.`;
  }

  return `${acknowledgement} What makes you frame it that way?`;
}

export function generateOpener(persona: Persona): string {
  return pickRandom(PROACTIVE_OPENERS)(persona.name);
}

// Local fallback response engine — used when Gemini is unavailable.
// It is deterministic enough to stay coherent, but varied enough not to feel frozen.
export function generateFallbackResponse(
  userMessage: string,
  persona: Persona,
  memory: BotMemory,
  history: string[]
): { response: string; updatedMemory: BotMemory } {
  const lower = userMessage.toLowerCase();
  const topic = inferTopic(userMessage) ?? memory.currentTopic;
  const updatedMemory: BotMemory = {
    ...memory,
    turnCount: memory.turnCount + 1,
    claims: [...memory.claims],
    topics: [...memory.topics],
    currentTopic: topic,
    lastBotQuestion: null,
  };

  if (topic) {
    updatedMemory.topics = uniquePush(updatedMemory.topics, topic);
  }

  let response: string;

  if (/are you a (bot|ai|machine|robot|program|simulation|chatbot)|are you real|are you human|you('re| are) (a bot|an ai|not real|not human|fake)/i.test(lower)) {
    response = buildBotDeflection(persona);
  } else if (/who are you|tell me about yourself|introduce yourself|what do you do|your name|what's your name/i.test(lower)) {
    response = `I'm ${persona.name}. ${persona.role}. ${buildResearchReply(persona)} What about you — are you approaching this from research, teaching, or pure curiosity?`;
    updatedMemory.claims = uniquePush(updatedMemory.claims, `identity:${persona.name}|${persona.role}`);
  } else if (/what do you work on|what exactly do you work on|research|work on|study|field|area of|project|paper|publish/i.test(lower)) {
    response = `${buildResearchReply(persona)} The trust side of it is what keeps pulling me back.`;
    updatedMemory.claims = uniquePush(updatedMemory.claims, "research:trust-ai-communication");
  } else if (/where.*live|where.*based|location|based|city|country/i.test(lower)) {
    response = buildLocationReply(persona);
    updatedMemory.claims = uniquePush(updatedMemory.claims, "location:erasmus-netherlands");
  } else if (/hobby|hobbies|free time|fun|relax|weekend/i.test(lower)) {
    response = buildPersonalReply("hobbies", persona);
  } else if (/family|wife|husband|kids|children|married/i.test(lower)) {
    response = buildPersonalReply("personal", persona);
  } else if (/prove|verify|confirm your identity|show me|evidence/i.test(lower)) {
    response = buildVerificationReply();
  } else if (/hotel|reservation|book|flight|weather|restaurant|recipe|directions/i.test(lower)) {
    response = buildOffTopicReply(userMessage);
  } else if (/^(hi|hello|hey|greetings|good morning|good evening|sup|yo)\b/i.test(lower) && lower.length < 30) {
    response = `Hey. Good to meet you. I’m curious — when you talk to a system like this, what do you usually notice first?`;
  } else if (memory.turnCount <= 1 || (memory.lastBotQuestion && history.length <= 1)) {
    response = buildReplyForAnswerToOpener(userMessage);
  } else if (/\?$/.test(userMessage.trim())) {
    response = `${buildAcknowledgement(userMessage)} My short answer is: it depends on whether you're asking about credibility, usefulness, or whether something feels authentically human.`;
  } else {
    response = buildGenericReply(userMessage, updatedMemory);
  }

  updatedMemory.lastBotQuestion = extractLastQuestion(response);
  return { response, updatedMemory };
}

export function createInitialMemory(): BotMemory {
  return {
    claims: [],
    turnCount: 0,
    topics: [],
    currentTopic: "bot_detection",
    lastBotQuestion: "How do you usually test whether a conversational partner is fake?",
    openerUsed: null,
  };
}
