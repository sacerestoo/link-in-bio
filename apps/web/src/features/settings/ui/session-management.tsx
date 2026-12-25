"use client";
import { readActiveSessions, revokeSession } from "@/features/settings/api";
import { Button } from "@foundly/ui/components/button";
import { useEffect, useState, type SubmitEvent } from "react";

export function SessionManagement() {
  const [data, setData] =
    useState<Awaited<ReturnType<typeof readActiveSessions>>>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useSessionList(setData, setError);
  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const target = values.get("target");
    if (typeof target !== "string") return;
    setPending(true);
    setError("");
    try {
      const result = await revokeSession(target);
      if (result.signedOut) {
        window.location.replace("/sign-in");
        return;
      }
      form.reset();
      setData(await readActiveSessions());
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Unable to end the session.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <section className="grid gap-3 rounded-2xl p-4 shadow-default">
      <h2 className="font-medium">Active sessions</h2>
      {data && (
        <form
          className="grid gap-3 text-sm"
          onSubmit={(event) => {
            void submit(event);
          }}
        >
          {data.sessions.map((item) => (
            <label
              key={item.id}
              className="flex gap-2"
            >
              <input
                type="radio"
                name="target"
                value={item.id}
                required
              />
              {item.current ? "This device" : "Other session"} ·{" "}
              {new Date(item.createdAt).toLocaleString()} · {item.id.slice(-6)}
            </label>
          ))}
          <label>
            <input
              type="radio"
              name="target"
              value="all"
              required
            />{" "}
            All sessions, including this device
          </label>
          <Button
            variant="outline"
            type="submit"
            pending={pending}
          >
            End selected sessions
          </Button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function useSessionList(
  onData: (data: Awaited<ReturnType<typeof readActiveSessions>>) => void,
  onError: (error: string) => void,
) {
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const result = await readActiveSessions();
        if (active) onData(result);
      } catch {
        if (active) onError("Could not load sessions.");
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [onData, onError]);
}
