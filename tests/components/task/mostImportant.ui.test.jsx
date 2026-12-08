import React from 'react'; // explicit import — see src/App.jsx's comment for why
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TaskTable from '../../../src/components/dashboard/TaskTable.jsx';
import TaskCard from '../../../src/components/mobile/TaskCard.jsx';
import TaskActionSheet from '../../../src/components/mobile/TaskActionSheet.jsx';
import PreviousUpdatesContent from '../../../src/components/task/PreviousUpdatesContent.jsx';
import TaskFormModal from '../../../src/components/task/TaskFormModal.jsx';
import MostImportantBadge from '../../../src/components/task/MostImportantBadge.jsx';
import { MOST_IMPORTANT_LABEL, isMostImportant } from '../../../src/utils/mostImportant.js';
import { useColumnVisibility } from '../../../src/hooks/useColumnVisibility.js';
import { COLUMN_DEFINITIONS } from '../../../src/utils/dashboardColumns.js';

// "انتہائی اہم کام": the red tag wherever a task shows, and the admin's checkbox in the task form.
const { markedTask } = vi.hoisted(() => ({
  markedTask: {
    id: 't1',
    codeNumber: '261201',
    title: 'عطیات بکس کی سالانہ رپورٹ',
    assignees: [{ id: 'u1', name: 'Ali' }],
    responsibility: 'IT',
    deadline: '2026-12-20T00:00:00.000Z',
    lastUpdateAt: null,
    status: 'ongoing',
    timeStatus: { type: 'remaining', days: 5 },
    completionPercent: 40,
    performanceRating: '-',
    isMostImportant: true,
  },
}));
const plainTask = { ...markedTask, id: 't2', codeNumber: '261202', isMostImportant: false };
const oldTask = (() => {
  // eslint-disable-next-line no-unused-vars
  const { isMostImportant: _omit, ...rest } = markedTask;
  return { ...rest, id: 't3', codeNumber: '261203' };
})();

vi.mock('../../../src/services/tasks.api.js', () => ({
  getTask: vi.fn().mockResolvedValue(markedTask),
  createTask: vi.fn().mockResolvedValue({ id: 't9' }),
  updateTask: vi.fn().mockResolvedValue({ id: 't1' }),
}));
vi.mock('../../../src/services/taskUpdates.api.js', () => ({
  getTaskUpdates: vi.fn().mockResolvedValue({ items: [], meta: { page: 1, totalPages: 1, total: 0 } }),
  createTaskUpdate: vi.fn(),
}));
vi.mock('../../../src/services/users.api.js', () => ({
  getUsers: vi.fn().mockResolvedValue({ items: [{ id: 'u1', name: 'Ali', responsibility: 'IT' }], meta: {} }),
}));
vi.mock('react-hot-toast', () => ({ default: { success: vi.fn(), error: vi.fn() } }));

import { createTask, updateTask, getTask } from '../../../src/services/tasks.api.js';

function withClient(ui) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

function TableHarness(props) {
  const columnVisibility = useColumnVisibility('dashboard.visibleColumns.v1', COLUMN_DEFINITIONS);
  return (
    <TaskTable
      columnVisibility={columnVisibility}
      meta={{ page: 1, totalPages: 1 }}
      isLoading={false}
      isError={false}
      page={1}
      pageSize={25}
      onPageChange={vi.fn()}
      onPageSizeChange={vi.fn()}
      onEdit={vi.fn()}
      onUpdate={vi.fn()}
      onViewUpdates={vi.fn()}
      onSendReminder={vi.fn()}
      sortBy="deadline"
      sortOrder="asc"
      onSortChange={vi.fn()}
      {...props}
    />
  );
}

const rowOf = (code) => screen.getByText(code).closest('tr');

describe('the red "انتہائی اہم" tag', () => {
  it('isMostImportant: only an explicit true counts; a task without the field is not marked', () => {
    expect(isMostImportant(markedTask)).toBe(true);
    expect(isMostImportant(plainTask)).toBe(false);
    expect(isMostImportant(oldTask)).toBe(false);
    expect(isMostImportant(undefined)).toBe(false);
  });

  it('is red with the label', () => {
    render(<MostImportantBadge />);
    const badge = screen.getByText(MOST_IMPORTANT_LABEL);
    expect(MOST_IMPORTANT_LABEL).toBe('انتہائی اہم');
    expect(badge.className).toContain('bg-red-600');
    expect(badge.className).toContain('text-white');
  });

  it.each([[false], [true]])('dashboard table (admin=%s): on the marked row only', (isAdmin) => {
    render(<TableHarness tasks={[markedTask, plainTask, oldTask]} isAdmin={isAdmin} />);
    expect(within(rowOf('261201')).getByText(MOST_IMPORTANT_LABEL)).toBeInTheDocument();
    expect(within(rowOf('261202')).queryByText(MOST_IMPORTANT_LABEL)).not.toBeInTheDocument();
    expect(within(rowOf('261203')).queryByText(MOST_IMPORTANT_LABEL)).not.toBeInTheDocument();
  });

  it('mobile card: on the marked card only', () => {
    const { unmount } = render(<TaskCard task={markedTask} onOpen={vi.fn()} />);
    expect(screen.getByText(MOST_IMPORTANT_LABEL)).toBeInTheDocument();
    unmount();
    render(<TaskCard task={oldTask} onOpen={vi.fn()} />);
    expect(screen.queryByText(MOST_IMPORTANT_LABEL)).not.toBeInTheDocument();
  });

  it.each([[false], [true]])('mobile task sheet (admin=%s): shown for a marked task', (isAdmin) => {
    withClient(
      <TaskActionSheet task={markedTask} isAdmin={isAdmin} onClose={vi.fn()} onUpdate={vi.fn()} onViewUpdates={vi.fn()} onEdit={vi.fn()} onSendReminder={vi.fn()} onEditSyntheticRating={vi.fn()} />
    );
    expect(within(screen.getByRole('dialog')).getByText(MOST_IMPORTANT_LABEL)).toBeInTheDocument();
  });

  it('Task Details: shown on screen, and left out of the PNG export (data-export-exclude)', async () => {
    getTask.mockResolvedValueOnce(markedTask);
    withClient(<PreviousUpdatesContent taskId="t1" />);
    const badge = await screen.findByText(MOST_IMPORTANT_LABEL);
    expect(badge.closest('[data-export-exclude]')).not.toBeNull();
  });

  it('Task Details: nothing for a task that is not marked', async () => {
    getTask.mockResolvedValueOnce(oldTask);
    withClient(<PreviousUpdatesContent taskId="t3" />);
    await screen.findByText('261203');
    expect(screen.queryByText(MOST_IMPORTANT_LABEL)).not.toBeInTheDocument();
  });
});

function futureDate() {
  const d = new Date();
  d.setDate(d.getDate() + 10);
  return d.toISOString().slice(0, 10);
}

async function fillNewTask() {
  fireEvent.change(screen.getByLabelText('کام کا عنوان'), { target: { value: 'نیا کام' } });
  fireEvent.click(await screen.findByText('Ali'));
  await waitFor(() => expect(screen.getByText('IT')).toBeInTheDocument());
  fireEvent.change(screen.getByLabelText('ذمہ داری'), { target: { value: 'IT' } });
  fireEvent.change(screen.getByLabelText('آخری تاریخ'), { target: { value: futureDate() } });
}

describe('the "انتہائی اہم کام" checkbox in the task form', () => {
  beforeEach(() => {
    createTask.mockClear();
    updateTask.mockClear();
  });

  it('new task: unticked by default; ticked sends isMostImportant: true', async () => {
    withClient(<TaskFormModal isOpen onClose={vi.fn()} mode="create" />);
    const box = screen.getByLabelText('انتہائی اہم کام');
    expect(box).not.toBeChecked();
    await fillNewTask();
    fireEvent.click(box);
    fireEvent.click(screen.getByText('محفوظ کریں'));
    await waitFor(() => expect(createTask).toHaveBeenCalledWith(expect.objectContaining({ title: 'نیا کام', isMostImportant: true })));
  });

  it('new task left unticked: the request has no isMostImportant at all', async () => {
    withClient(<TaskFormModal isOpen onClose={vi.fn()} mode="create" />);
    await fillNewTask();
    fireEvent.click(screen.getByText('محفوظ کریں'));
    await waitFor(() => expect(createTask).toHaveBeenCalled());
    expect(createTask.mock.calls[0][0]).not.toHaveProperty('isMostImportant');
  });

  it('edit: shows the current value; saving without touching it sends nothing for it', async () => {
    withClient(<TaskFormModal isOpen onClose={vi.fn()} mode="edit" task={markedTask} />);
    await screen.findByDisplayValue(markedTask.title);
    expect(screen.getByLabelText('انتہائی اہم کام')).toBeChecked();
    fireEvent.click(screen.getByText('محفوظ کریں'));
    await waitFor(() => expect(updateTask).toHaveBeenCalled());
    expect(updateTask.mock.calls[0][1]).not.toHaveProperty('isMostImportant');
  });

  it('edit: ticking an old task sends true; un-ticking a marked one sends false', async () => {
    const { unmount } = withClient(<TaskFormModal isOpen onClose={vi.fn()} mode="edit" task={oldTask} />);
    await screen.findByDisplayValue(oldTask.title);
    expect(screen.getByLabelText('انتہائی اہم کام')).not.toBeChecked();
    fireEvent.click(screen.getByLabelText('انتہائی اہم کام'));
    fireEvent.click(screen.getByText('محفوظ کریں'));
    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('t3', expect.objectContaining({ isMostImportant: true })));
    unmount();

    updateTask.mockClear();
    withClient(<TaskFormModal isOpen onClose={vi.fn()} mode="edit" task={markedTask} />);
    await screen.findByDisplayValue(markedTask.title);
    fireEvent.click(screen.getByLabelText('انتہائی اہم کام'));
    fireEvent.click(screen.getByText('محفوظ کریں'));
    await waitFor(() => expect(updateTask).toHaveBeenCalledWith('t1', expect.objectContaining({ isMostImportant: false })));
  });
});
