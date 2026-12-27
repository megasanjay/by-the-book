/**
 * Thin wrapper around the browser's built-in speech synthesis and speech
 * recognition (Web Speech API). Nothing is hosted by this app.
 */

/** TypeScript's DOM types don't include the recognizer itself. */
interface Recognizer extends EventTarget {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  processLocally?: boolean;
  start: () => void;
  abort: () => void;
}

interface RecognizerClass {
  new (): Recognizer;
  /** Newer Chrome only: on-device recognition. */
  available?: (options: LocalOptions) => Promise<string>;
}

interface LocalOptions {
  langs: string[];
  processLocally: boolean;
}

export interface Heard {
  /** Possible transcripts, best first. Empty if nothing was said. */
  guesses: string[];
  /** Web Speech API error code, if listening failed. */
  error?: string;
}

/** Accept a partial transcript once it has stopped changing for this long. */
const SETTLE_MS = 700;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function useSpeech() {
  const synth = window.speechSynthesis as SpeechSynthesis | undefined;
  const scope = window as unknown as Record<
    string,
    RecognizerClass | undefined
  >;
  const Recognition = scope.SpeechRecognition ?? scope.webkitSpeechRecognition;

  const lang = navigator.language.startsWith("en")
    ? navigator.language
    : "en-US";

  // Prefer on-device recognition where its language pack is installed.
  let local = false;
  Recognition?.available?.({ langs: [lang], processLocally: true })
    .then((status) => (local = status === "available"))
    .catch(() => {});

  let recognizer: Recognizer | undefined;
  // Held here because Chrome can garbage-collect an utterance mid-sentence,
  // and then never fires its end event.
  let utterance: SpeechSynthesisUtterance | undefined;
  /** Bumped by cancel(), so a multi-sentence speak() knows to give up. */
  let generation = 0;

  const speakSentence = (text: string) => {
    return new Promise<void>((resolve) => {
      if (!synth) return resolve();
      const current = new SpeechSynthesisUtterance(text);
      utterance = current;
      current.lang = lang;
      // Some browsers occasionally drop the end event. Don't hang on it.
      const watchdog = setTimeout(
        () => {
          if (utterance === current) synth.cancel();
          resolve();
        },
        5000 + text.length * 150,
      );
      const done = () => {
        clearTimeout(watchdog);
        resolve();
      };
      current.addEventListener("end", done);
      current.addEventListener("error", done);
      synth.speak(current);
    });
  };

  /** Speaks sentence by sentence: Chrome cuts off long utterances. */
  const speak = async (text: string) => {
    const mine = generation;
    for (const sentence of text.split(/(?<=[.!?]\)?)\s+/)) {
      if (mine !== generation) return;
      await speakSentence(sentence);
    }
  };

  /** Listens for one phrase. Resolves when it's heard, or on silence. */
  const listen = () => {
    return new Promise<Heard>((resolve) => {
      if (!Recognition) return resolve({ guesses: [], error: "unsupported" });

      const rec = new Recognition();
      recognizer = rec;
      rec.lang = lang;
      rec.interimResults = true;
      rec.maxAlternatives = 5;
      if (local) rec.processLocally = true;

      let guesses: string[] = [];
      let error: string | undefined;
      let settle: ReturnType<typeof setTimeout> | undefined;

      rec.addEventListener("result", (e) => {
        const { results } = e as Event & {
          results: SpeechRecognitionResultList;
        };
        const result = results[results.length - 1]!;
        guesses = Array.from(result, (alt) => alt.transcript);
        clearTimeout(settle);
        settle = setTimeout(() => rec.abort(), result.isFinal ? 0 : SETTLE_MS);
      });
      rec.addEventListener("error", (e) => {
        error = (e as Event & { error: string }).error;
      });
      // Always fires last, including after an error or abort(). Waiting for it
      // means the microphone is released before we speak again.
      rec.addEventListener("end", () => {
        clearTimeout(settle);
        if (recognizer === rec) recognizer = undefined;
        resolve(guesses.length ? { guesses } : { guesses, error });
      });

      try {
        rec.start();
      } catch {
        resolve({ guesses: [], error: "start-failed" });
      }
    });
  };

  const cancel = () => {
    generation++;
    if (synth?.speaking || synth?.pending) synth.cancel();
    recognizer?.abort();
  };

  return {
    canSpeak: !!synth,
    canListen: !!Recognition,
    speak,
    listen,
    cancel,
    sleep,
  };
}
