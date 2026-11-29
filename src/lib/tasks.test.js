import { describe, expect, it } from 'vitest';
import { COLUMNS, createTask, nextOrderInColumn, renumberColumn, tasksByColumn } from './tasks';

const task = (id, status, order) => ({ id, status, order, title: id });

describe('createTask', () => {
  it('fills in defaults and timestamps', () => {
    const created = createTask({ title: 'Write tests' });
    expect(created).toMatchObject({
      title: 'Write tests',
      description: '',
      status: 'backlog',
      order: 0,
      priority: 'medium',
      dueDate: null,
    });
    expect(created.id).toEqual(expect.any(String));
    expect(created.createdAt).toBe(created.updatedAt);
  });

  it('gives every task its own id', () => {
    expect(createTask({ title: 'a' }).id).not.toBe(createTask({ title: 'b' }).id);
  });
});

describe('tasksByColumn', () => {
  it('returns every column, even empty ones', () => {
    expect(Object.keys(tasksByColumn([]))).toEqual(COLUMNS.map((c) => c.id));
  });

  it('groups tasks by status and sorts them by order', () => {
    const grouped = tasksByColumn([task('b', 'ready', 1), task('a', 'ready', 0), task('c', 'finished', 0)]);
    expect(grouped.ready.map((t) => t.id)).toEqual(['a', 'b']);
    expect(grouped.finished.map((t) => t.id)).toEqual(['c']);
  });

  it('puts tasks with an unknown status into Backlog', () => {
    expect(tasksByColumn([task('x', 'archived', 0)]).backlog.map((t) => t.id)).toEqual(['x']);
  });
});

describe('nextOrderInColumn', () => {
  it('starts an empty column at 0', () => {
    expect(nextOrderInColumn([task('a', 'ready', 4)], 'backlog')).toBe(0);
  });

  it('goes one past the highest order in the column', () => {
    expect(nextOrderInColumn([task('a', 'backlog', 0), task('b', 'backlog', 5)], 'backlog')).toBe(6);
  });
});

describe('renumberColumn', () => {
  it('renumbers only the given column in the given order', () => {
    const tasks = [task('a', 'ready', 0), task('b', 'ready', 1), task('c', 'finished', 7)];
    const result = renumberColumn(tasks, 'ready', ['b', 'a']);
    expect(result.find((t) => t.id === 'b').order).toBe(0);
    expect(result.find((t) => t.id === 'a').order).toBe(1);
    expect(result.find((t) => t.id === 'c').order).toBe(7);
  });

  it('does not mutate the input', () => {
    const tasks = [task('a', 'ready', 0), task('b', 'ready', 1)];
    renumberColumn(tasks, 'ready', ['b', 'a']);
    expect(tasks[0].order).toBe(0);
  });
});
