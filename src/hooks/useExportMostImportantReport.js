import { useCallback, useState } from 'react';
import { saveAs } from 'file-saver';
import toast from 'react-hot-toast';
import { exportMostImportantReport } from '../services/reports.api.js';
import { buildExportFilename } from '../utils/exportFilename.js';

export const MOST_IMPORTANT_REPORT_ERROR = 'رپورٹ نہیں بن سکی، دوبارہ کوشش کریں۔';

// "انتہائی اہم کاموں کی رپورٹ" — the same pattern as useExportReport: a binary file, so no React
// Query; own loading state; the file is saved with file-saver; a failure is toasted here.
export function useExportMostImportantReport() {
  const [isLoading, setIsLoading] = useState(false);

  const run = useCallback(async (params) => {
    setIsLoading(true);
    try {
      const blob = await exportMostImportantReport(params);
      saveAs(blob, buildExportFilename('most-important-report', params.format));
    } catch (err) {
      toast.error(MOST_IMPORTANT_REPORT_ERROR);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  return { run, isLoading };
}
