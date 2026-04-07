import { useState } from "react";

import type { ChatMessage } from "../types";

type ChatPanelProps = {
  messages: ChatMessage[];
  busy: boolean;
  onSend: (text: string) => Promise<void>;
};

export function ChatPanel({ messages, busy, onSend }: ChatPanelProps) {
  const [draft, setDraft] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) {
      return;
    }

    try {
      await onSend(text);
      setDraft("");
    } catch {
      setDraft(text);
    }
  }

  return (
    <section className="panel chat-panel">
      <div className="panel-header">
        <p className="eyebrow">Planning Chat</p>
        <h2>Clarify the brief before you lock the roadmap.</h2>
      </div>

      <div className="chat-thread">
        {messages.length ? (
          messages.map((message) => (
            <article
              key={message.id}
              className={message.role === "assistant" ? "message assistant" : "message user"}
            >
              <span className="message-role">
                {message.role === "assistant" ? "Planner" : "You"}
              </span>
              <p>{message.text}</p>
            </article>
          ))
        ) : (
          <div className="empty-state">
            <p>The planner conversation will appear here once you start a project.</p>
          </div>
        )}
      </div>

      <form className="chat-composer" onSubmit={handleSubmit}>
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Add a constraint, answer a question, or ask the planner to reshape the scope."
          rows={4}
          disabled={busy}
        />
        <button className="secondary-button" type="submit" disabled={busy || !draft.trim()}>
          {busy ? "Sending..." : "Send"}
        </button>
      </form>
    </section>
  );
}
