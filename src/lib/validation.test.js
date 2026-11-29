import { describe, expect, it } from 'vitest';
import { boardSchema, profileSchema, taskSchema } from './validation';

describe('profileSchema', () => {
  it.each(['ilia', 'Ilia_2026', '  trimmed  '])('accepts "%s"', (username) => {
    expect(profileSchema.safeParse({ username }).success).toBe(true);
  });

  it.each([
    ['ab', 'at least 3'],
    ['a'.repeat(25), 'at most 24'],
    ['ilia t', 'Only letters'],
    ['илья', 'Only letters'],
  ])('rejects "%s"', (username, message) => {
    const result = profileSchema.safeParse({ username });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toContain(message);
  });
});

describe('taskSchema', () => {
  it('requires a non-blank title', () => {
    const result = taskSchema.safeParse({ title: '   ' });
    expect(result.success).toBe(false);
    expect(result.error.issues[0].message).toBe('Title is required');
  });

  it('defaults description and priority', () => {
    expect(taskSchema.parse({ title: 'Task' })).toMatchObject({ description: '', priority: 'medium' });
  });

  it('limits the title to 120 characters', () => {
    expect(taskSchema.safeParse({ title: 'x'.repeat(121) }).success).toBe(false);
  });
});

describe('boardSchema', () => {
  it('repairs bad optional fields instead of dropping the task', () => {
    const [task] = boardSchema.parse([
      { id: '1', title: 'Old task', order: 0, status: 'archived', priority: 'urgent', description: 42 },
    ]);
    expect(task).toMatchObject({ status: 'backlog', priority: 'medium', description: '', dueDate: null });
  });

  it('rejects a task without an id', () => {
    expect(boardSchema.safeParse([{ title: 'No id', order: 0 }]).success).toBe(false);
  });
});
