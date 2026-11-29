import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import App from './App';
import { STORAGE_KEYS } from './lib/storageKeys';

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

function column(name) {
  return screen.getByRole('heading', { name: new RegExp(`^${name}:`) }).closest('section');
}

async function createProfile(user, name) {
  await user.type(screen.getByLabelText('Profile name'), name);
  await user.click(screen.getByRole('button', { name: 'Create profile' }));
}

async function openNewBoard(user, name = 'ilia') {
  renderApp('/profiles');
  await createProfile(user, name);
  await screen.findByRole('heading', { name: 'Board' });
}

describe('App', () => {
  it('sends a visitor without a profile to the profiles page', () => {
    renderApp('/');
    expect(screen.getByRole('heading', { name: 'Create a profile to start' })).toBeInTheDocument();
  });

  it('shows a validation error for a too-short profile name', async () => {
    const user = userEvent.setup();
    renderApp('/profiles');
    await createProfile(user, 'ab');
    expect(await screen.findByRole('alert')).toHaveTextContent('at least 3 characters');
  });

  it('creates a profile and opens a board with example tasks', async () => {
    const user = userEvent.setup();
    renderApp('/profiles');
    await createProfile(user, 'ilia');

    expect(await screen.findByRole('heading', { name: 'Board' })).toBeInTheDocument();
    expect(within(column('Backlog')).getByText('Drag this card to Ready')).toBeInTheDocument();
    expect(within(column('Finished')).getByText('Create a profile')).toBeInTheDocument();
  });

  it('adds a task to Backlog and saves it in localStorage', async () => {
    const user = userEvent.setup();
    await openNewBoard(user);

    await user.click(within(column('Backlog')).getByRole('button', { name: 'Add card' }));
    await user.type(screen.getByPlaceholderText('Write new task...'), 'Ship the release');
    await user.click(screen.getByRole('button', { name: 'Add' }));

    expect(within(column('Backlog')).getByText('Ship the release')).toBeInTheDocument();

    const [profile] = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.profiles));
    const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEYS.board(profile.id)));
    expect(saved).toContainEqual(expect.objectContaining({ title: 'Ship the release', status: 'backlog' }));
  });

  it('filters cards by title with the search box', async () => {
    const user = userEvent.setup();
    await openNewBoard(user);

    await user.type(screen.getByRole('searchbox', { name: 'Search tasks' }), 'due date');

    expect(screen.getByText('Set a due date on a card')).toBeInTheDocument();
    expect(screen.queryByText('Drag this card to Ready')).not.toBeInTheDocument();
    expect(screen.getByText('Clear search to drag cards')).toBeInTheDocument();
  });

  it('does not allow two profiles with the same name', async () => {
    const user = userEvent.setup();
    renderApp('/profiles');
    await createProfile(user, 'ilia');
    await user.click(await screen.findByRole('button', { name: /ilia/ }));
    await user.click(screen.getByRole('button', { name: 'Switch profile' }));
    await createProfile(user, 'ILIA');
    expect(await screen.findByRole('alert')).toHaveTextContent('already used');
  });
});
