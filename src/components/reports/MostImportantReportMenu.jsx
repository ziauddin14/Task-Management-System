import React, { useEffect, useRef, useState } from 'react'; // explicit import — see src/App.jsx's comment for why
import { FileText } from 'lucide-react';
import { PAGE_BUTTON_GHOST } from '../../utils/uiClasses.js';

export const MOST_IMPORTANT_REPORT_LABEL = 'انتہائی اہم کاموں کی رپورٹ';
const FORMATS = [
  { value: 'pdf', label: 'PDF' },
  { value: 'jpeg', label: 'JPEG' },
];

const FORMAT_BUTTON =
  'flex h-10 flex-1 items-center justify-center rounded-tk-btn border border-tk-line bg-white px-3 text-[14px] font-semibold text-tk-ink hover:bg-tk-hover disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tk-green-700';

// The admin's one-click report of the tasks marked "انتہائی اہم کام" among the dashboard's current
// filters: the button, then PDF or JPEG — the file downloads. `onExport(format)` builds the request
// from the page's filters (DashboardPage). variant "page": the dashboard header's button with a
// small popover; "menuItem": a row in the phone's "مزید" sheet, with the two choices under it.
function MostImportantReportMenu({ onExport, isLoading = false, variant = 'page', onDone }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open || variant !== 'page') return undefined;
    function onPointerDown(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, variant]);

  async function choose(format) {
    try {
      await onExport(format);
      setOpen(false);
      onDone?.();
    } catch {
      // The hook already showed the error; the choice stays open to try again.
    }
  }

  const choices = (
    <div className="flex flex-col gap-2">
      <p className="text-[13px] leading-tk-label text-tk-muted">{isLoading ? 'رپورٹ بن رہی ہے…' : 'فارمیٹ منتخب کریں'}</p>
      <div className="flex gap-2" dir="ltr">
        {FORMATS.map(({ value, label }) => (
          <button key={value} type="button" disabled={isLoading} onClick={() => choose(value)} className={FORMAT_BUTTON}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );

  if (variant === 'menuItem') {
    return (
      <div className="w-full">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          className="flex h-10 w-full items-center gap-2 rounded-md px-2 text-start text-sm text-gray-700 hover:bg-gray-50"
        >
          <FileText className="h-4 w-4 text-red-600" aria-hidden="true" />
          {MOST_IMPORTANT_REPORT_LABEL}
        </button>
        {open && <div className="px-2 pb-2 pt-1">{choices}</div>}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button type="button" onClick={() => setOpen((prev) => !prev)} aria-expanded={open} className={PAGE_BUTTON_GHOST}>
        <FileText className="h-[18px] w-[18px] text-red-600" aria-hidden="true" />
        {MOST_IMPORTANT_REPORT_LABEL}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label={MOST_IMPORTANT_REPORT_LABEL}
          className="absolute end-0 top-full z-20 mt-2 w-[240px] rounded-tk-card border border-tk-line bg-white p-3 shadow-tk-lift"
        >
          {choices}
        </div>
      )}
    </div>
  );
}

export default MostImportantReportMenu;
