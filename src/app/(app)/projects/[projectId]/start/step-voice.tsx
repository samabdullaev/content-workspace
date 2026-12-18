"use client";

import { ArrowRightIcon, RefreshCwIcon } from "lucide-react";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { VoiceOption } from "@/lib/onboarding/prompts";
import { saveBrandFields } from "../brain/actions";
import { suggestVoices } from "./actions";
import { ChoiceCard, ErrorLine, StepFrame, Thinking, useStartNav } from "./step-frame";
import type { SetupState } from "./steps";

export function StepVoice({ state }: { state: SetupState }) {
  const { projectId } = state;
  const { go } = useStartNav(projectId);
  const [voices, setVoices] = useState<VoiceOption[] | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [error, setError] = useState<string>();
  const [loading, startLoading] = useTransition();
  const [saving, startSaving] = useTransition();

  if (!state.brand.onboarded) {
    return (
      <StepFrame step="voice" title="Pick a voice" description="Postbrain needs to know the brand first." onSkip={() => go("channels")}>
        <Button type="button" className="self-start" onClick={() => go("brand")}>
          Go to About your brand
        </Button>
      </StepFrame>
    );
  }

  function load() {
    setError(undefined);
    setPicked(null);
    startLoading(async () => {
      const result = await suggestVoices(projectId);
      if (result.error || !result.voices) return setError(result.error ?? "No voices came back. Try again.");
      setVoices(result.voices);
    });
  }

  function save() {
    if (picked === null || !voices) return;
    const voice = voices[picked];
    setError(undefined);
    startSaving(async () => {
      // The chosen traits become the brand's tone of voice (Brand brain → Voice).
      const result = await saveBrandFields(projectId, { character: voice.traits });
      if (result.error) return setError(result.error);
      toast.success(`Voice set: ${voice.name}`);
      go("channels");
    });
  }

  return (
    <StepFrame
      step="voice"
      title="Pick a voice"
      description="Same brand, three ways to sound. Pick the one you'd actually post. You can fine-tune it in Brand brain later."
      onSkip={() => go("channels")}
      skipLabel={voices ? "Keep my current voice" : "Skip for now"}
      actions={
        voices ? (
          <>
            <Button type="button" onClick={save} disabled={picked === null || saving}>
              {saving ? "Saving…" : "Use this voice"}
              <ArrowRightIcon />
            </Button>
            <Button type="button" variant="outline" onClick={load} disabled={loading || saving}>
              <RefreshCwIcon /> Try three more
            </Button>
          </>
        ) : (
          <Button type="button" onClick={load} disabled={loading}>
            {loading ? "Writing samples…" : "Show me three voices"}
          </Button>
        )
      }
    >
      {loading ? <Thinking text="Writing the same post three ways…" /> : null}
      <ErrorLine message={error} />
      {voices && !loading ? (
        <div role="radiogroup" aria-label="Voices" className="grid gap-3 md:grid-cols-3">
          {voices.map((voice, i) => (
            <ChoiceCard key={`${voice.name}-${i}`} selected={picked === i} onSelect={() => setPicked(i)} disabled={saving}>
              <span className="text-sm font-semibold">{voice.name}</span>
              <span className="rounded-lg bg-panel p-3 text-sm leading-relaxed break-words whitespace-pre-line">{voice.sample}</span>
              <span className="line-clamp-4 text-xs text-muted-foreground">{voice.traits}</span>
            </ChoiceCard>
          ))}
        </div>
      ) : null}
      {!voices && !loading && state.brand.character ? (
        <div className="rounded-xl border bg-panel p-3">
          <p className="text-xs font-medium text-muted-foreground">Current voice</p>
          <p className="mt-1 line-clamp-4 text-sm break-words whitespace-pre-line">{state.brand.character}</p>
        </div>
      ) : null}
    </StepFrame>
  );
}
