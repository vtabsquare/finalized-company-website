import React, { lazy, Suspense, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles } from 'lucide-react';
import type { Product } from '../types';
import './agent/agent.css';
const Agent = lazy(() => import('./agent/Agent'));

export interface AiChatBotProps {
  onScheduleDemo: (interestProduct?: string) => void;
  onSelectProduct: (product: Product) => void;
  onNavigateTab: (tabId: any) => void;
  /** The live product list, so "See Details" buttons open the right page. */
  products?: Product[];
  /** Kept for compatibility; the assistant no longer opens the sandbox. */
  onOpenSandbox?: () => void;
  isLightMode?: boolean;
}

export function AiChatBot(props: AiChatBotProps) {
  const [mounted, mount] = useState(false);
  const [open, toggle] = useState(false);
  const launcher = useRef<HTMLButtonElement>(null);
  function close() {
    toggle(false);
    requestAnimationFrame(() => launcher.current?.focus());
  }
  return createPortal(
    <div className="va-root" data-light={!!props.isLightMode}>
      {!open && (
        <button
          className="va-launch"
          id="ai-bot-launcher-btn"
          type="button"
          aria-label="Open VTAB Square AI Agent"
          aria-haspopup="dialog"
          ref={launcher}
          onClick={() => {
            mount(true);
            toggle(true);
          }}
        >
          <Sparkles size={21} /> Ask VTAB
        </button>
      )}
      {mounted && (
        <Suspense
          fallback={
            open ? (
              <button className="va-launch" onClick={close}>
                Opening…
              </button>
            ) : null
          }
        >
          <Agent {...props} open={open} close={close} />
        </Suspense>
      )}
    </div>,
    document.body,
  );
}
