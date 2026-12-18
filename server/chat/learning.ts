/**
 * What the assistant learns from: every question and answer is logged (without
 * personal details), visitors can rate answers, and low-confidence or poorly rated
 * answers become "knowledge gaps". The weekly job (scripts/chatLearningJob.ts) drafts
 * answers for the most common gaps; once the team approves one in Supabase, the
 * assistant uses it within five minutes. Nothing a visitor types changes what the
 * assistant tells other visitors until a person has approved it.
 */
import { randomUUID } from 'node:crypto';

export interface LearningConfig {
  supabaseUrl?: string;
  supabaseServiceKey?: string;
  enabled?: boolean;
}

export interface TurnLog {
  sessionId: string;
  question: string;
  answer: string;
  confidence: string;
  topic: string;
  sources: string[];
  needsHuman: boolean;
  mode: 'ai' | 'fallback';
  page?: string;
  latencyMs: number;
}

/** Remove things that identify a person before anything is stored. */
export function redact(text: string): string {
  return text
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[email]')
    .replace(/(?:\+?\d[\d\s().-]{7,}\d)/g, '[phone]')
    .replace(/\b(?:\d[ -]?){13,19}\b/g, '[number]');
}

export class LearningLog {
  constructor(private cfg: LearningConfig) {}

  get active() {
    return Boolean(this.cfg.enabled && this.cfg.supabaseUrl && this.cfg.supabaseServiceKey);
  }

  private async insert(table: string, row: Record<string, unknown>) {
    if (!this.active) return;
    try {
      const res = await fetch(`${this.cfg.supabaseUrl}/rest/v1/${table}`, {
        method: 'POST',
        headers: {
          apikey: this.cfg.supabaseServiceKey!,
          Authorization: `Bearer ${this.cfg.supabaseServiceKey}`,
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        },
        body: JSON.stringify(row),
        signal: AbortSignal.timeout(6000),
      });
      if (!res.ok) console.error(`Chat learning: ${table} insert failed (${res.status})`);
    } catch {
      console.error(`Chat learning: ${table} insert failed`);
    }
  }

  /** Returns the message id the visitor's rating will refer to. Never blocks the reply. */
  logTurn(t: TurnLog): string {
    const id = randomUUID();
    void this.insert('chat_messages', {
      id,
      session_id: t.sessionId.slice(0, 64),
      question: redact(t.question).slice(0, 2000),
      answer: redact(t.answer).slice(0, 6000),
      confidence: t.confidence,
      topic: t.topic.slice(0, 120),
      sources: t.sources.slice(0, 12),
      needs_human: t.needsHuman,
      mode: t.mode,
      page: (t.page || '').slice(0, 200),
      latency_ms: Math.round(t.latencyMs),
    });
    return id;
  }

  logFeedback(messageId: string, rating: 'up' | 'down', comment?: string) {
    void this.insert('chat_feedback', {
      message_id: messageId,
      rating,
      comment: comment ? redact(comment).slice(0, 1000) : null,
    });
  }
}
