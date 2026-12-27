import type { Action } from "~/utils/strategy";
import type { VoiceIntent } from "~/utils/speech";
import {
  tryOnScopeDispose,
  useDocumentVisibility,
  useWakeLock,
} from "@vueuse/core";

export type VoiceStatus = "off" | "speaking" | "listening" | "paused";

/** What voice mode needs from the training page. */
export interface VoiceTable {
  /** Changes whenever there's something new to say (hand or phase). */
  key: () => string;
  /** Learn mode: only read aloud, never use the microphone. */
  readOnly: () => boolean;
  answering: () => boolean;
  dealText: () => string;
  feedbackText: () => string;
  hintText: () => string;
  /** Why this play isn't possible right now, or null if it is. */
  blocked: (action: Action) => string | null;
  /** The plays to offer when we didn't understand. */
  choices: () => string;
  answer: (action: Action) => void;
  next: () => void;
}

const MIC_BLOCKED =
  "The microphone is blocked. Allow it in your browser's site settings. If you installed the app, try opening it in the browser instead.";

const ERRORS: Record<string, string> = {
  "not-allowed": MIC_BLOCKED,
  "service-not-allowed": MIC_BLOCKED,
  "audio-capture": "No microphone was found.",
  network:
    "This browser needs an internet connection to understand speech. Learn mode still reads hands aloud offline.",
  "language-not-supported":
    "This browser can't understand spoken English on this device.",
  unsupported:
    "This browser can't listen for answers. Try Chrome or Safari, or use Learn mode, which only reads aloud.",
};
const GENERIC_ERROR =
  "Listening keeps failing. Try turning voice mode on again.";

/** Give up after this many failures in a row that aren't just silence. */
const MAX_FAILURES = 5;

/**
 * Hands-free training. Each hand and phase is one "step": read the hand and
 * listen for a play, or read the feedback and deal again. A new hand, a tap
 * or a pause cancels the current step and starts the one that now applies.
 */
export function useVoiceMode(table: VoiceTable) {
  const { canSpeak, speak, listen, cancel, sleep, canListen } = useSpeech();
  const wakeLock = useWakeLock();
  const visibility = useDocumentVisibility();

  const enabled = ref(false);
  const paused = ref(false);
  const status = ref<VoiceStatus>("off");
  const heard = ref("");
  const error = ref("");

  let currentStep = 0;

  const say = async (text: string) => {
    status.value = "speaking";
    await speak(toSpeech(text));
  };

  const step = async () => {
    const id = ++currentStep;
    const stale = () => id !== currentStep;
    cancel();
    if (!enabled.value || visibility.value === "hidden") return;

    /** Keeps listening through silence. Null means this step is over. */
    const hear = async (): Promise<{ intent: VoiceIntent | null } | null> => {
      let failures = 0;
      while (!stale()) {
        // Let the speaker go quiet, so we don't hear ourselves.
        await sleep(250 + failures * 500);
        if (stale()) return null;
        status.value = paused.value ? "paused" : "listening";
        const result = await listen();
        if (stale()) return null;

        if (result.guesses.length) {
          heard.value = result.guesses[0]!.trim();
          return { intent: parseIntent(result.guesses) };
        }
        if (!result.error || result.error === "no-speech") {
          failures = 0;
          continue;
        }
        if (ERRORS[result.error] || ++failures >= MAX_FAILURES) {
          fail(ERRORS[result.error] ?? GENERIC_ERROR);
          return null;
        }
      }
      return null;
    };

    if (paused.value) {
      status.value = "paused";
      if (table.readOnly() || !canListen) return;
      for (;;) {
        const result = await hear();
        if (!result) return;
        const { intent } = result;
        if (intent?.type === "command" && intent.command === "resume") {
          paused.value = false;
          return;
        }
      }
    }

    if (!table.answering()) {
      await say(table.feedbackText());
      if (stale()) return;
      await sleep(table.readOnly() ? 1500 : 600);
      if (!stale()) table.next();
      return;
    }

    if (!canListen) return fail(ERRORS.unsupported!);

    heard.value = "";
    await say(table.dealText());
    let explained = false;
    while (!stale()) {
      const result = await hear();
      if (!result) return;
      const { intent } = result;

      if (!intent) {
        // Say this once per hand, so kitchen noise doesn't cause nagging.
        if (!explained) await say(`Sorry, I missed that. ${table.choices()}`);
        explained = true;
      } else if (intent.type === "action") {
        const reason = table.blocked(intent.action);
        if (!reason) return table.answer(intent.action);
        await say(reason);
      } else if (intent.command === "repeat") {
        await say(table.dealText());
      } else if (intent.command === "hint") {
        await say(table.hintText());
      } else if (intent.command === "skip") {
        return table.next();
      } else if (intent.command === "pause") {
        await say("Paused. Say resume to carry on.");
        if (!stale()) paused.value = true;
        return;
      }
    }
  };

  /** Must be called from a tap: browsers block speech until there is one. */
  const start = () => {
    error.value = "";
    if (!canSpeak) {
      error.value = "This browser can't read text aloud.";
      return;
    }
    enabled.value = true;
    paused.value = false;
    // A phone that locks itself stops both speech and listening.
    if (wakeLock.isSupported.value) wakeLock.request("screen").catch(() => {});
    step();
  };

  const stop = () => {
    enabled.value = false;
    paused.value = false;
    status.value = "off";
    heard.value = "";
    currentStep++;
    cancel();
    wakeLock.release().catch(() => {});
  };

  const fail = (message: string) => {
    stop();
    error.value = message;
    // They may not be looking at the screen.
    speak(message);
  };

  watch([table.key, paused, visibility], () => {
    if (enabled.value) step();
  });

  tryOnScopeDispose(stop);

  return { enabled, paused, status, heard, error, start, stop };
}
