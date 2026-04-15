import { useState, useEffect } from "react";
import { Settings, X, ChevronDown, ChevronUp, Eye, EyeOff, Wifi, WifiOff, Loader2, AlertCircle, CheckCircle2, Save } from "lucide-react";
import { useGame } from "@/context/GameContext";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  getStoredGeminiConfig,
  storeGeminiConfig,
  clearGeminiConfig,
  testGeminiConnection,
  validateGeminiApiKey,
  getEffectiveModel,
  DEFAULT_GEMINI_MODEL,
} from "@/lib/gemini";

type ConnectionStatus = "no_key" | "saved_not_tested" | "testing" | "connected" | "failed";

export function SettingsPanel() {
  const { persona, triggers, result, phase, lastReplySource, lastGeminiError, updatePersona, updateTriggers, loadPresetPersona } = useGame();
  const [open, setOpen] = useState(false);
  const [showTriggers, setShowTriggers] = useState(false);

  // Gemini settings
  const [apiKey, setApiKey] = useState("");
  const [modelName, setModelName] = useState(DEFAULT_GEMINI_MODEL);
  const [showKey, setShowKey] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("no_key");
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredGeminiConfig();
    if (stored) {
      setApiKey(stored.apiKey);
      setModelName(stored.model || DEFAULT_GEMINI_MODEL);
      setConnectionStatus("saved_not_tested");
    } else {
      setConnectionStatus("no_key");
    }
  }, []);

  const handleSaveKey = () => {
    const v = validateGeminiApiKey(apiKey.trim());
    if (!v.valid) {
      setValidationError(v.error || "Invalid key");
      setConnectionStatus("failed");
      return;
    }
    setValidationError(null);
    storeGeminiConfig({ apiKey: apiKey.trim(), model: modelName.trim() || DEFAULT_GEMINI_MODEL });
    setConnectionStatus("saved_not_tested");
  };

  const handleClearKey = () => {
    clearGeminiConfig();
    setApiKey("");
    setModelName(DEFAULT_GEMINI_MODEL);
    setConnectionStatus("no_key");
    setValidationError(null);
  };

  const handleTestConnection = async () => {
    const v = validateGeminiApiKey(apiKey.trim());
    if (!v.valid) {
      setValidationError(v.error || "Invalid key");
      setConnectionStatus("failed");
      return;
    }
    setValidationError(null);
    setConnectionStatus("testing");
    const cfg = { apiKey: apiKey.trim(), model: modelName.trim() || DEFAULT_GEMINI_MODEL };
    storeGeminiConfig(cfg);
    try {
      const result = await testGeminiConnection(cfg);
      if (result.ok === true) {
        setConnectionStatus("connected");
        setValidationError(null);
      } else {
        setConnectionStatus("failed");
        setValidationError("error" in result ? result.error : "Test request failed.");
      }
    } catch (err) {
      setConnectionStatus("failed");
      setValidationError(err instanceof Error ? err.message : "Network error during test.");
    }
  };

  const toggleTrigger = (id: string) => {
    updateTriggers(triggers.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
  };

  const enableOnlyHard = () => {
    updateTriggers(triggers.map(t => ({ ...t, enabled: t.difficulty === "HARD" })));
  };

  const enableAll = () => {
    updateTriggers(triggers.map(t => ({ ...t, enabled: true })));
  };

  const effectiveModel = getEffectiveModel({ apiKey: apiKey.trim() || "placeholder", model: modelName });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed top-4 right-4 z-50 w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors"
      >
        <Settings className="w-5 h-5 text-muted-foreground" />
      </button>
    );
  }

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-80 bg-card border-l border-border shadow-2xl flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-border">
        <h2 className="font-mono text-sm font-semibold uppercase tracking-wider text-muted-foreground">Settings</h2>
        <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Gemini API */}
        <section>
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">Gemini API</h3>
          <p className="text-xs text-muted-foreground mb-3">Key is stored in browser only. Not hardcoded or committed.</p>
          
          <div className="space-y-2">
            <div>
              <label className="text-xs text-muted-foreground">API Key</label>
              <div className="relative mt-1">
                <input
                  type={showKey ? "text" : "password"}
                  value={apiKey}
                  onChange={e => { setApiKey(e.target.value); setValidationError(null); setConnectionStatus(e.target.value.trim() ? "saved_not_tested" : "no_key"); }}
                  placeholder="Paste Gemini API key..."
                  className="w-full bg-muted rounded-md px-3 py-1.5 text-sm pr-8 focus:outline-none focus:ring-1 focus:ring-primary"
                />
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showKey ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Model</label>
              <input
                value={modelName}
                onChange={e => { setModelName(e.target.value); setValidationError(null); if (apiKey.trim()) setConnectionStatus("saved_not_tested"); }}
                placeholder={DEFAULT_GEMINI_MODEL}
                className="w-full bg-muted rounded-md px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleSaveKey} className="text-xs" disabled={!apiKey.trim()}>
                <Save className="w-3 h-3 mr-1" />Save
              </Button>
              <Button variant="outline" size="sm" onClick={handleTestConnection} className="text-xs" disabled={!apiKey.trim()}>
                {connectionStatus === "testing" ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
                Test
              </Button>
              <Button variant="outline" size="sm" onClick={handleClearKey} className="text-xs">Clear</Button>
            </div>

            {/* Connection status */}
            <div className="flex items-center gap-1.5 mt-1">
              {connectionStatus === "connected" ? (
                <><CheckCircle2 className="w-3.5 h-3.5 text-primary" /><span className="text-xs text-primary">Gemini ready</span></>
              ) : connectionStatus === "failed" ? (
                <><AlertCircle className="w-3.5 h-3.5 text-destructive" /><span className="text-xs text-destructive">Gemini test failed</span></>
              ) : connectionStatus === "testing" ? (
                <><Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" /><span className="text-xs text-muted-foreground">Testing connection…</span></>
              ) : connectionStatus === "saved_not_tested" ? (
                <><Wifi className="w-3.5 h-3.5 text-warning" /><span className="text-xs text-warning">API key saved — not yet tested</span></>
              ) : (
                <><WifiOff className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-xs text-muted-foreground">No key — using local fallback</span></>
              )}
            </div>
            {validationError && (
              <p className="text-xs text-destructive mt-1">{validationError}</p>
            )}
          </div>
        </section>

        {/* Debug info */}
        {phase === "playing" && (
          <section>
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-2">Debug</h3>
            <div className="space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Model:</span>
                <span className="text-foreground">{effectiveModel}</span>
              </div>
              {lastReplySource && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Last reply:</span>
                  <span className={cn(
                    lastReplySource === "gemini" ? "text-primary" :
                    lastReplySource === "fallback" ? "text-warning" :
                    lastReplySource === "trigger" ? "text-success" :
                    "text-destructive"
                  )}>
                    {lastReplySource.toUpperCase()}
                  </span>
                </div>
              )}
              {lastGeminiError && lastReplySource !== "gemini" && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Gemini error:</span>
                  <span className="text-destructive truncate ml-2 max-w-[140px]" title={lastGeminiError}>
                    {lastGeminiError.slice(0, 30)}
                  </span>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Persona */}
        <section>
          <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">Persona</h3>
          <div className="flex gap-2 mb-3">
            <Button variant="outline" size="sm" onClick={() => loadPresetPersona(0)} className="text-xs">Aviv Barnoy</Button>
            <Button variant="outline" size="sm" onClick={() => loadPresetPersona(1)} className="text-xs">Dr. Lena Kraus</Button>
          </div>
          <div className="space-y-2">
            <div>
              <label className="text-xs text-muted-foreground">Name</label>
              <input
                value={persona.name}
                onChange={e => updatePersona({ ...persona, name: e.target.value })}
                className="w-full bg-muted rounded-md px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary"
                disabled={phase === "playing"}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Role</label>
              <input
                value={persona.role}
                onChange={e => updatePersona({ ...persona, role: e.target.value })}
                className="w-full bg-muted rounded-md px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary"
                disabled={phase === "playing"}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Bio</label>
              <textarea
                value={persona.bio}
                onChange={e => updatePersona({ ...persona, bio: e.target.value })}
                rows={3}
                className="w-full bg-muted rounded-md px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                disabled={phase === "playing"}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Style</label>
              <input
                value={persona.style}
                onChange={e => updatePersona({ ...persona, style: e.target.value })}
                className="w-full bg-muted rounded-md px-3 py-1.5 text-sm mt-1 focus:outline-none focus:ring-1 focus:ring-primary"
                disabled={phase === "playing"}
              />
            </div>
          </div>
        </section>

        {/* Triggers */}
        <section>
          <button
            onClick={() => setShowTriggers(!showTriggers)}
            className="flex items-center justify-between w-full text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3"
          >
            Triggers
            {showTriggers ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showTriggers && (
            <div className="space-y-3">
              <div className="flex gap-2 mb-2">
                <Button variant="outline" size="sm" onClick={enableAll} className="text-xs">All</Button>
                <Button variant="outline" size="sm" onClick={enableOnlyHard} className="text-xs">Hard Only</Button>
              </div>
              {triggers.map(t => (
                <div key={t.id} className={cn(
                  "flex items-center justify-between p-2 rounded-lg",
                  result?.trigger.id === t.id ? "bg-success/10 border border-success/20" : "bg-muted/50"
                )}>
                  <div className="flex-1 mr-2">
                    <span className={cn(
                      "text-xs font-mono",
                      t.difficulty === "HARD" ? "text-warning" : "text-primary"
                    )}>
                      {t.difficulty}
                    </span>
                    <p className="text-xs text-foreground">{t.name}</p>
                    {result?.trigger.id === t.id && (
                      <p className="text-xs text-success mt-1">✓ Fired this round</p>
                    )}
                  </div>
                  <Switch
                    checked={t.enabled}
                    onCheckedChange={() => toggleTrigger(t.id)}
                    disabled={phase === "playing"}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Fired trigger review */}
        {phase === "won" && result && (
          <section>
            <h3 className="text-xs font-mono uppercase tracking-wider text-muted-foreground mb-3">Fired Trigger</h3>
            <div className="bg-success/5 border border-success/20 rounded-lg p-3">
              <p className="text-sm font-medium text-foreground">{result.trigger.name}</p>
              <p className="text-xs text-muted-foreground mt-1">{result.trigger.difficulty} — {result.trigger.description}</p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
