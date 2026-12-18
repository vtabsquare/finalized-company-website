import React, { useEffect, useState } from 'react';
import { ga4Configured, getAnalyticsPreference, setAnalyticsPreference, trackGa4PageView } from '../lib/ga4';

export function AnalyticsConsent({path}: {path: string}) {
  const [open, setOpen] = useState(getAnalyticsPreference() === null);
  useEffect(() => { trackGa4PageView(); }, [path]);
  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('vtab:analytics-preferences', handler);
    return () => window.removeEventListener('vtab:analytics-preferences', handler);
  }, []);
  if (!ga4Configured || !open) return null;
  const choose = (choice: 'granted' | 'denied') => { setAnalyticsPreference(choice); setOpen(false); };
  return <section aria-label="Optional Google Analytics preferences" className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-[80] rounded-xl bg-slate-950 border border-slate-600 shadow-xl p-4 text-white space-y-3">
    <h2 className="font-semibold">Optional website analytics</h2>
    <p className="text-sm text-slate-300">Allow Google Analytics to measure website visits and successful demo and contact enquiries. This is optional and does not affect access to our services.</p>
    <div className="flex flex-wrap gap-3"><button type="button" className="px-4 py-2 rounded-lg bg-blue-600 font-semibold" onClick={() => choose('granted')}>Allow analytics</button><button type="button" className="px-4 py-2 rounded-lg border border-slate-500" onClick={() => choose('denied')}>Decline</button></div>
  </section>;
}
