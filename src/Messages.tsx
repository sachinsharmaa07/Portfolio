import { useState, useEffect } from "react";
import { ArrowUp, RefreshCw, Sparkles } from "lucide-react";
const statusText: Record<string, string> = {
  accepted:
    "Accepted by the email provider. This connection cannot confirm delivery.",
  queued: "Accepted by the email provider. Waiting for delivery confirmation.",
  sent: "Sent by the provider. Delivery is still pending.",
  delivered: "Delivered to the receiving mail server.",
  failed: "Delivery failed. Please contact Sachin on LinkedIn.",
  delayed: "Delivery delayed. The provider is still trying.",
};
async function api(path: string, body?: object) {
  const r = await fetch(
    "/api/messages/" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const d = await r.json();
  if (!r.ok) throw Error(d.error || "Request unavailable.");
  return d;
}
export default function Messages() {
  const [enabled, enable] = useState<boolean | null>(null);
  const [email, setEmail] = useState(""),
    [message, setMessage] = useState("");
  const [review, setReview] = useState<{ token: string; refined: string }>();
  const [version, choose] = useState("refined"),
    [status, setStatus] = useState(""),
    [error, setError] = useState("");
  const [busy, setBusy] = useState(false),
    [attempted, mark] = useState(false);
  useEffect(() => {
    api("config")
      .then((d) => enable(d.enabled))
      .catch(() => enable(false));
  }, []);
  async function check() {
    if (!review) return;
    try {
      const d = await api("status/" + review.token);
      setStatus(d.status);
      setError("");
    } catch {
      setError("Delivery status unavailable. Check again later.");
    }
  }
  const pending =
    status !== "" &&
    status !== "delivered" &&
    status !== "failed" &&
    status !== "accepted";
  useEffect(() => {
    if (!pending) return;
    let count = 0;
    const timer = setInterval(() => {
      check();
      if (++count >= 6) clearInterval(timer);
    }, 5000);
    return () => clearInterval(timer);
  }, [pending]);
  async function submit() {
    setBusy(true);
    setError("");
    try {
      if (!review) setReview(await api("review", { email, message }));
      else {
        mark(true);
        const d = await api("send", { token: review.token, version });
        setStatus(d.status);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request unavailable.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      className="messages"
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy && enabled && !status) submit();
      }}
    >
      <div className="recipient">
        <b>SK</b> Sachin Kumar
      </div>
      <p className="bubble">
        Have a question about my work or an opportunity to share?
      </p>
      {!status && !review && (
        <>
          <label>
            Reply email
            <input
              type="email"
              required
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              disabled={busy}
            />
          </label>
          <label>
            Message
            <textarea
              rows={4}
              minLength={12}
              maxLength={2000}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a message…"
              disabled={busy}
            />
          </label>
          {enabled === false ? (
            <p role="status">
              Email is currently offline. Please use LinkedIn below.
            </p>
          ) : (
            <small>
              Review shares your message with Google Gemini for relevance and
              wording. You decide what to send.
            </small>
          )}
          <button disabled={!enabled || busy}>
            <Sparkles size={16} />
            {busy ? "Reviewing…" : "Review with Gemini"}
          </button>
        </>
      )}
      {review && !status && (
        <>
          <small>Reply to {email} · Review the wording before sending.</small>
          <div className="switch">
            {["refined", "original"].map((v) => (
              <button
                key={v}
                type="button"
                disabled={busy || attempted}
                aria-pressed={version === v}
                onClick={() => choose(v)}
              >
                {v === "refined" ? "Refined" : "Original"}
              </button>
            ))}
          </div>
          <p className="bubble outgoing">
            {version === "original" ? message : review.refined}
          </p>
          <div>
            {!attempted && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setReview(undefined);
                  setError("");
                }}
              >
                Edit draft
              </button>
            )}{" "}
            <button disabled={busy}>
              <ArrowUp size={16} />
              {busy
                ? "Sending…"
                : attempted
                  ? "Retry submission"
                  : "Send email"}
            </button>
          </div>
        </>
      )}
      {status && (
        <>
          <p className="bubble outgoing">
            {version === "original" ? message : review?.refined}
          </p>
          <p role="status">{statusText[status]}</p>
          {pending && (
            <button type="button" onClick={check}>
              <RefreshCw size={15} />
              Check delivery
            </button>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
