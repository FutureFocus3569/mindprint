"use client";

import { useEffect, useState } from "react";
import { COMMUNITY } from "@/lib/community/config";

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/**
 * Add the app to the home screen. Android and desktop Chrome get a real install
 * button; iPhone gets the two taps Safari needs. Hidden once installed.
 */
export function InstallApp() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as PromptEvent);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    queueMicrotask(() => {
      setInstalled(standalone);
      setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    });
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (installed) return <p className="text-sm text-ink-faint">You’re using the app.</p>;
  return (
    <div className="flex flex-col gap-3 rounded-3xl border border-line bg-surface p-5">
      <p className="font-medium">Get {COMMUNITY.name} on your phone</p>
      <p className="text-sm text-ink-quiet">It opens full screen like any other app, with The Overlap, chats and notifications one tap away.</p>
      {prompt ? (
        <button
          type="button"
          onClick={async () => {
            await prompt.prompt();
            setPrompt(null);
          }}
          className="inline-flex min-h-11 items-center self-start rounded-full bg-accent-fill px-5 font-medium text-accent-ink"
        >
          Install the app
        </button>
      ) : ios ? (
        <ol className="list-decimal pl-5 text-sm text-ink-quiet">
          <li>In Safari, tap the Share button (the square with an arrow).</li>
          <li>Choose “Add to Home Screen”, then “Add”.</li>
        </ol>
      ) : (
        <p className="text-sm text-ink-quiet">On your phone, open this page in Chrome or Safari and choose “Add to Home Screen” or “Install app” from the browser menu.</p>
      )}
    </div>
  );
}
