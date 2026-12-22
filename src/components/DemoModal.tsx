import { trackGa4Event } from '../lib/ga4';
import React, { useState, useEffect, useRef } from 'react';
import { X, Calendar, CheckCircle2, Briefcase, Loader2 } from 'lucide-react';
import { DemoFormState } from '../types';
import { trackBusinessEvent } from '../lib/analyticsService';
import { SERVICES } from '../data/services';

const ENQUIRY_TOPICS = ['General Inquiry', ...SERVICES.map(service => service.name)];

interface DemoModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialInterest?: string;
  referralSource?: string;
}

export const DemoModal: React.FC<DemoModalProps> = ({
  isOpen,
  onClose,
  initialInterest = '',
  referralSource = 'website'
}) => {
  const [form, setForm] = useState<DemoFormState>({
    fullName: '',
    workEmail: '',
    companyName: '',
    teamSize: '10-50 Employees',
    interestArea: initialInterest || 'General Inquiry',
    preferredDate: '',
    message: ''
  });

  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const submitting = useRef(false);
  const wasOpen = useRef(false);
  useEffect(() => {
    if (isOpen && !wasOpen.current) {
      setSubmitError('');
      if (submitted) {
        setForm({fullName:'',workEmail:'',companyName:'',teamSize:'10-50 Employees',interestArea:initialInterest || 'General Inquiry',preferredDate:'',message:''});
        setSubmitted(false);
      }
    }
    wasOpen.current = isOpen;
  }, [isOpen, submitted, initialInterest]);

  useEffect(() => {
    if (initialInterest) {
      setForm((prev) => ({ ...prev, interestArea: initialInterest }));
    }
  }, [initialInterest]);

  const isPricingEnquiry = referralSource === 'reporting-studio-pricing';
  const isServicesEnquiry = referralSource === 'reporting-studio-services';
  const enquiryTitle = isPricingEnquiry
    ? 'Request Reporting Studio Pricing'
    : isServicesEnquiry
      ? 'Request Reporting Studio Services'
      : 'Talk to Our Team';
  const enquiryButtonText = isPricingEnquiry
    ? 'Request Pricing'
    : isServicesEnquiry
      ? 'Request Services'
      : 'Send Inquiry';
  const enquiryDescription = isPricingEnquiry
    ? 'Tell us about your licensing needs and we will prepare a quotation.'
    : isServicesEnquiry
      ? 'Tell us about your implementation, training or AMC requirements.'
      : 'Leave your details and we will get back to you.';

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current || submitted) return;
    submitting.current = true;
    setLoading(true);
    trackGa4Event('demo_submit_attempt');
    
    setSubmitError('');
    try {
      let pricingNotes = '';
      if (isPricingEnquiry) {
        try {
          const stored = sessionStorage.getItem('vtab_reporting_cost_estimate');
          if (stored) {
            const values = JSON.parse(stored) as Record<string, unknown>;
            const amounts = [values.implementation, values.annualLicense, values.annualSupport];
            if (amounts.every(v => typeof v === 'number' && Number.isFinite(v) && v >= 0)) {
              const [implementation, annualLicense, annualSupport] = amounts as number[];
              const format = (v: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(v);
              pricingNotes = [
                'Customer-entered current reporting platform cost estimate (INR):',
                'One-time implementation: ' + format(implementation),
                'Annual licensing: ' + format(annualLicense),
                'Annual maintenance and support: ' + format(annualSupport),
                'Estimated current 3-year total: ' + format(implementation + 3 * (annualLicense + annualSupport)),
                'VTAB quotation and savings are not assumed; pricing to be confirmed.'
              ].join('\n');
            }
          }
        } catch { /* Invalid or unavailable saved estimate: submit the inquiry without it. */ }
      }
      const response = await fetch('/api/enquiry', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, message: [form.message.trim(), pricingNotes].filter(Boolean).join('\n\n'), referralSource, website: '' }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && result.received === true) {
        trackGa4Event('generate_lead');
        trackBusinessEvent('demo_request');
        trackBusinessEvent('enquiry_success');
        if (isPricingEnquiry) sessionStorage.removeItem('vtab_reporting_cost_estimate');
        setSubmitted(true);
      } else {
        trackGa4Event('demo_submit_error');
        setSubmitError('We could not deliver your demo request. Please try again later.');
      }
    } catch (error) {
      console.error('Demo request failed:', error);
      trackGa4Event('demo_submit_error');
        setSubmitError('We could not deliver your demo request. Please try again later.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="demo-enquiry-title" className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl bg-white dark:bg-[#0b1120] rounded-2xl border border-slate-200 dark:border-slate-800/60 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)] dark:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col max-h-[95vh]">
        
        {/* Header Section */}
        <div className="flex items-start justify-between px-4 sm:px-8 pt-6 sm:pt-8 pb-5">
          <div className="flex flex-col gap-4">
            <div className="w-12 h-12 rounded-xl border border-slate-200 dark:border-slate-700/60 flex items-center justify-center bg-slate-50 dark:bg-slate-800/50 shadow-sm">
              <Briefcase className="w-5 h-5 text-slate-700 dark:text-slate-300" />
            </div>
            <div>
              <h2 id="demo-enquiry-title" className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">{enquiryTitle}</h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 font-medium">{enquiryDescription}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={loading} aria-label="Close enquiry dialog"
            className="p-2 -mr-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <div className="px-4 sm:px-8 pb-6 sm:pb-8 overflow-y-auto custom-scrollbar">
          {!submitted ? (
            <>
            {!isPricingEnquiry && !isServicesEnquiry && <button type="button" disabled={loading}
              className="mb-4 text-sm font-semibold text-teal-700 dark:text-cyan-300 underline underline-offset-4"
              onClick={() => { window.dispatchEvent(new Event('vtab:consult')); onClose(); }}>
              Prefer a shorter form? Request a free consultation
            </button>}
            <form id="demo-modal-form" onSubmit={handleSubmit} className="space-y-5 mt-2">
              {submitError && <p role="alert" className="text-sm text-red-500">{submitError} <a href="mailto:Contactsales@vtabsquare.com" className="underline">Email our sales team instead</a>.</p>}
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-fullName">Full Name</label>
                  <input
                    type="text"
                    required
                    id="demo-fullName" autoComplete="name" value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-workEmail">Work Email</label>
                  <input
                    type="email"
                    required
                    id="demo-workEmail" autoComplete="email" value={form.workEmail}
                    onChange={(e) => setForm({ ...form, workEmail: e.target.value })}
                    placeholder="sarah@company.com"
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-companyName">Company Name</label>
                  <input
                    type="text"
                    required
                    id="demo-companyName" autoComplete="organization" value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="Acme Corp"
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-teamSize">Team Size</label>
                  <select
                    id="demo-teamSize" value={form.teamSize}
                    onChange={(e) => setForm({ ...form, teamSize: e.target.value })}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm appearance-none cursor-pointer"
                    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}
                  >
                    <option className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">1-10 Employees</option>
                    <option className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">10-50 Employees</option>
                    <option className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">50-250 Employees</option>
                    <option className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">250+ Enterprise</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-interestArea">Area of Interest</label>
                  <select
                    id="demo-interestArea" value={form.interestArea}
                    onChange={(e) => setForm({ ...form, interestArea: e.target.value })}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm appearance-none cursor-pointer"
                    style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'%3E%3C/path%3E%3C/svg%3E")`, backgroundPosition: 'right 1rem center', backgroundRepeat: 'no-repeat', backgroundSize: '1.2em' }}
                  >
                    {!ENQUIRY_TOPICS.includes(form.interestArea) && (
                      <option className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white" value={form.interestArea}>{form.interestArea}</option>
                    )}
                    {ENQUIRY_TOPICS.map(topic => (
                      <option key={topic} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">{topic}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400 flex items-center gap-1.5" htmlFor="demo-preferredDate">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Preferred Date (optional)
                  </label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    id="demo-preferredDate" value={form.preferredDate}
                    onClick={(e) => {
                      try {
                        if ('showPicker' in e.currentTarget) {
                          e.currentTarget.showPicker();
                        }
                      } catch {}
                    }}
                    onFocus={(e) => {
                      try {
                        if ('showPicker' in e.currentTarget) {
                          e.currentTarget.showPicker();
                        }
                      } catch {}
                    }}
                    onChange={(e) => setForm({ ...form, preferredDate: e.target.value })}
                    className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm cursor-pointer dark:[color-scheme:dark] [color-scheme:light]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400" htmlFor="demo-message">Project Requirements / Notes</label>
                <textarea
                  rows={3}
                  id="demo-message" value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Current platform, approximate report or object count, target outcome and timeline"
                  className="w-full bg-transparent border border-slate-200 dark:border-slate-700/80 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-teal-600/30 dark:focus:ring-teal-500/30 focus:border-teal-600 dark:focus:border-teal-500 transition-all shadow-sm resize-none"
                />
                <p className="text-xs text-slate-500 dark:text-slate-400">Optional. Please do not enter credentials, customer data or confidential records. Our team will use your contact details to respond to this enquiry; no meeting is booked until confirmed.</p>
              </div>

            </form>
            </>
          ) : (
            <div className="text-center py-10 space-y-6">
              <div className="w-20 h-20 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-emerald-500 mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Request Received!</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed max-w-md mx-auto">
                  Thank you, <span className="font-semibold text-slate-900 dark:text-white">{form.fullName}</span>. Our team has received your request for <span className="font-semibold text-slate-900 dark:text-white">{form.interestArea}</span>.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-5 border border-slate-200 dark:border-slate-800 text-left text-sm space-y-2 text-slate-600 dark:text-slate-400 max-w-md mx-auto shadow-sm">
                <p>Your inquiry was delivered successfully.</p>
                <p>We will contact you at <span className="text-slate-900 dark:text-white font-medium">{form.workEmail}</span> to arrange the next step.</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-8 py-4 sm:py-5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/20 flex flex-col-reverse sm:flex-row justify-end gap-2.5 sm:gap-3 items-stretch sm:items-center">
          {submitted ? (
            <button
              onClick={() => {
                onClose();
              }}
              className="px-6 py-2.5 rounded-xl font-semibold text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer shadow-sm"
            >
              Close Window
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                disabled={loading}
                className="px-6 py-2.5 rounded-xl font-semibold text-sm text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="demo-modal-form"
                disabled={loading}
                className="px-7 py-2.5 rounded-xl font-semibold text-sm text-white bg-[#13596d] hover:bg-[#0f4757] dark:bg-teal-600 dark:hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed shadow-md transition-all cursor-pointer flex items-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>{enquiryButtonText}</span>
                )}
              </button>
            </>
          )}
        </div>

      </div>
    </div>
  );
};
