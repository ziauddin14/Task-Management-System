import { describe, it, expect, vi } from 'vitest';

vi.mock('../../src/services/apiClient.js', () => ({
  default: { get: vi.fn() },
}));

import apiClient from '../../src/services/apiClient.js';
import { exportMostImportantReport } from '../../src/services/reports.api.js';

describe('reports.api — exportMostImportantReport', () => {
  it('GETs /reports/most-important with the params as a blob and returns the blob', async () => {
    const blob = new Blob(['%PDF']);
    apiClient.get.mockResolvedValueOnce({ data: blob });
    const params = { assigneeId: 'u1', status: 'ongoing', format: 'pdf' };

    expect(await exportMostImportantReport(params)).toBe(blob);
    expect(apiClient.get).toHaveBeenCalledWith('/reports/most-important', { params, responseType: 'blob' });
  });
});
