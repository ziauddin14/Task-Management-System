import React, { useState } from 'react'; // explicit import — see src/App.jsx's comment for why
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardPage from '../../src/pages/DashboardPage.jsx';
import { useAuthStore } from '../../src/store/authStore.js';
import { PageActionsPortalProvider } from '../../src/contexts/PageActionsPortal.jsx';
import { setViewportWidth, resetViewport } from '../helpers/viewport.js';

// The admin's "انتہائی اہم کاموں کی رپورٹ" button on the dashboard: PDF or JPEG of the marked tasks
// among the CURRENT filters (the chosen ذمہ دار included).
function TestLayoutShell({ children }) {
  const [slot, setSlot] = useState(null);
  return (
    <>
      <div ref={setSlot} />
      <PageActionsPortalProvider target={slot}>{children}</PageActionsPortalProvider>
    </>
  );
}

const { summary, sampleTask } = vi.hoisted(() => ({
  summary: {
    byStatus: { ongoing: { count: 1, percent: 100 }, pending: { count: 0, percent: 0 }, complete: { count: 0, percent: 0 }, closed: { count: 0, percent: 0 } },
    byPerformance: {
      excellent: { count: 0, percent: 0 },
      good: { count: 0, percent: 0 },
      fair: { count: 0, percent: 0 },
      weak: { count: 0, percent: 0 },
      notApplicable: { count: 1, percent: 100 },
    },
    total: 1,
    ratings: {
      bands: { excellent: { count: 0, percent: 0 }, good: { count: 0, percent: 0 }, fair: { count: 0, percent: 0 }, weak: { count: 0, percent: 0 } },
      ratedCount: 0,
      unratedCount: 1,
      syntheticCount: 0,
      averageEffectivePercent: null,
      overallQuality: { band: null, percent: null },
    },
  },
  sampleTask: {
    id: 't1',
    codeNumber: '260801',
    title: 'Sample task',
    assignees: [{ id: 'u1', name: 'Ali' }],
    responsibility: 'IT',
    deadline: '2026-09-01T00:00:00.000Z',
    lastUpdateAt: null,
    status: 'ongoing',
    timeStatus: { type: 'remaining', days: 5 },
    completionPercent: 20,
    performanceRating: '-',
    isMostImportant: true,
  },
}));

vi.mock('../../src/services/dashboard.api.js', () => ({ getDashboardSummary: vi.fn().mockResolvedValue(summary) }));
vi.mock('../../src/services/tasks.api.js', () => ({
  getTasks: vi.fn().mockResolvedValue({ items: [sampleTask], meta: { page: 1, limit: 25, total: 1, totalPages: 1 } }),
  getTask: vi.fn().mockResolvedValue(sampleTask),
  closeTask: vi.fn(),
  createTask: vi.fn(),
  updateTask: vi.fn(),
  editSyntheticRating: vi.fn(),
  removeSyntheticRating: vi.fn(),
}));
vi.mock('../../src/services/users.api.js', () => ({
  getUsers: vi.fn().mockResolvedValue({ items: [{ id: 'u1', name: 'Ali' }], meta: {} }),
}));
vi.mock('../../src/services/taskUpdates.api.js', () => ({
  getTaskUpdates: vi.fn().mockResolvedValue({ items: [], meta: { page: 1, totalPages: 1, total: 0 } }),
  createTaskUpdate: vi.fn(),
}));
vi.mock('../../src/services/reports.api.js', () => ({
  exportReport: vi.fn().mockResolvedValue(new Blob(['x'])),
  exportUserSummary: vi.fn(),
  exportMostImportantReport: vi.fn(),
  triggerReminders: vi.fn().mockResolvedValue({ remindersSent: 0 }),
}));
vi.mock('../../src/services/notifications.api.js', () => ({
  sendAdminNotification: vi.fn(),
  sendTaskReminder: vi.fn(),
  getAdminNotificationHistory: vi.fn().mockResolvedValue({ items: [], meta: { page: 1, limit: 20, total: 0, totalPages: 1 } }),
}));
vi.mock('../../src/services/activity.api.js', () => ({ getActivitySummary: vi.fn().mockResolvedValue({ inactiveCount: 0, inactivityDays: 7 }) }));
vi.mock('file-saver', () => ({ saveAs: vi.fn() }));
vi.mock('react-hot-toast', () => ({ default: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }) }));

import { exportMostImportantReport, exportReport } from '../../src/services/reports.api.js';
import { saveAs } from 'file-saver';
import toast from 'react-hot-toast';

const BUTTON = 'انتہائی اہم کاموں کی رپورٹ';

function renderDashboard(role, url = '/') {
  useAuthStore.getState().login({ id: 'me', name: 'Admin', role }, 'jwt');
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[url]}>
        <TestLayoutShell>
          <DashboardPage />
        </TestLayoutShell>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('"انتہائی اہم کاموں کی رپورٹ" on the dashboard', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
    window.localStorage.clear();
    exportMostImportantReport.mockReset();
    exportReport.mockClear();
    saveAs.mockClear();
    toast.error.mockClear();
  });
  afterEach(() => resetViewport());

  it('a Zimmedar does not get the button (but sees the red tag on their task)', async () => {
    renderDashboard('user');
    await screen.findByText('260801');
    expect(screen.queryByRole('button', { name: BUTTON })).not.toBeInTheDocument();
    expect(screen.getByText('انتہائی اہم')).toBeInTheDocument();
  });

  it('admin: button → PDF sends the current filters (the chosen ذمہ دار) + format, and saves the file', async () => {
    exportMostImportantReport.mockResolvedValue(new Blob(['%PDF']));
    renderDashboard('admin', '/?assigneeId=u1&status=ongoing&search=بکس&page=3');
    await screen.findByText('260801');

    fireEvent.click(screen.getByRole('button', { name: BUTTON }));
    fireEvent.click(screen.getByRole('button', { name: 'PDF' }));

    await waitFor(() => expect(exportMostImportantReport).toHaveBeenCalledTimes(1));
    const params = exportMostImportantReport.mock.calls[0][0];
    expect(params).toMatchObject({ assigneeId: 'u1', status: 'ongoing', search: 'بکس', format: 'pdf' });
    expect(params).not.toHaveProperty('page');
    expect(params).not.toHaveProperty('limit');
    await waitFor(() => expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), expect.stringMatching(/^most-important-report-\d{4}-\d{2}-\d{2}\.pdf$/)));
    expect(exportReport).not.toHaveBeenCalled();
    // The choice closes after a successful download.
    await waitFor(() => expect(screen.queryByRole('button', { name: 'PDF' })).not.toBeInTheDocument());
  });

  it('admin: JPEG asks for format=jpeg and saves a .jpg', async () => {
    exportMostImportantReport.mockResolvedValue(new Blob(['jpg']));
    renderDashboard('admin');
    await screen.findByText('260801');
    fireEvent.click(screen.getByRole('button', { name: BUTTON }));
    fireEvent.click(screen.getByRole('button', { name: 'JPEG' }));
    await waitFor(() => expect(exportMostImportantReport).toHaveBeenCalledWith(expect.objectContaining({ format: 'jpeg' })));
    await waitFor(() => expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), expect.stringMatching(/\.jpg$/)));
  });

  it('while the report is being made: the choices are disabled and say so', async () => {
    let finish;
    exportMostImportantReport.mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    renderDashboard('admin');
    await screen.findByText('260801');
    fireEvent.click(screen.getByRole('button', { name: BUTTON }));
    fireEvent.click(screen.getByRole('button', { name: 'PDF' }));
    expect(await screen.findByText('رپورٹ بن رہی ہے…')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'PDF' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'JPEG' })).toBeDisabled();
    finish(new Blob(['x']));
    await waitFor(() => expect(saveAs).toHaveBeenCalled());
  });

  it('a failure: an Urdu error, no file, and the choice stays open to try again', async () => {
    exportMostImportantReport.mockRejectedValue(new Error('boom'));
    renderDashboard('admin');
    await screen.findByText('260801');
    fireEvent.click(screen.getByRole('button', { name: BUTTON }));
    fireEvent.click(screen.getByRole('button', { name: 'PDF' }));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('رپورٹ نہیں بن سکی، دوبارہ کوشش کریں۔'));
    expect(saveAs).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'PDF' })).not.toBeDisabled();
  });

  it('phone: the admin finds it in the "مزید" actions, with the same two choices', async () => {
    setViewportWidth(390);
    exportMostImportantReport.mockResolvedValue(new Blob(['x']));
    renderDashboard('admin', '/?assigneeId=u1');
    fireEvent.click(await screen.findByRole('button', { name: BUTTON }));
    fireEvent.click(screen.getByRole('button', { name: 'JPEG' }));
    await waitFor(() => expect(exportMostImportantReport).toHaveBeenCalledWith(expect.objectContaining({ assigneeId: 'u1', format: 'jpeg' })));
  });

  it('phone: a Zimmedar does not get it', async () => {
    setViewportWidth(390);
    renderDashboard('user');
    await screen.findAllByText(/./);
    expect(screen.queryByRole('button', { name: BUTTON })).not.toBeInTheDocument();
  });
});
