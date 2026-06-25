import { render, screen, waitFor, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthProvider, useAuth } from '../context/AuthContext';

vi.mock('../api/axios', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

import API from '../api/axios';

function TestComponent() {
  const { user, loading, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(loading)}</span>
      <span data-testid="user">{user ? user.username : 'null'}</span>
      <button onClick={() => login('admin', 'pass')}>Login</button>
      <button onClick={logout}>Logout</button>
    </div>
  );
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('should resolve to loading=false and user=null with no token', async () => {
    localStorage.removeItem('dprd_token');

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
      expect(screen.getByTestId('user').textContent).toBe('null');
    });
  });

  it('should set loading=false when no token exists', async () => {
    localStorage.removeItem('dprd_token');

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
    expect(screen.getByTestId('user').textContent).toBe('null');
  });

  it('should check auth when token exists', async () => {
    localStorage.setItem('dprd_token', 'test-token');
    API.get.mockResolvedValue({ data: { user: { username: 'admin', role: 'admin' } } });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('user').textContent).toBe('admin');
    });
    expect(API.get).toHaveBeenCalledWith('/auth/me');
  });

  it('should clear localStorage on failed auth check', async () => {
    localStorage.setItem('dprd_token', 'invalid-token');
    API.get.mockRejectedValue(new Error('401'));

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
    expect(localStorage.getItem('dprd_token')).toBeNull();
    expect(screen.getByTestId('user').textContent).toBe('null');
  });

  it('should login and set user', async () => {
    API.get.mockRejectedValue(new Error('no token'));
    API.post.mockResolvedValue({
      data: { token: 'new-token', user: { username: 'admin', role: 'admin' } },
    });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      screen.getByText('Login').click();
    });

    expect(API.post).toHaveBeenCalledWith('/auth/login', { username: 'admin', password: 'pass' });
    expect(localStorage.getItem('dprd_token')).toBe('new-token');
    expect(screen.getByTestId('user').textContent).toBe('admin');
  });

  it('should logout and clear user', async () => {
    localStorage.setItem('dprd_token', 'test-token');
    API.get.mockResolvedValue({ data: { user: { username: 'admin' } } });

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('user').textContent).toBe('admin');
    });

    act(() => {
      screen.getByText('Logout').click();
    });

    expect(screen.getByTestId('user').textContent).toBe('null');
    expect(localStorage.getItem('dprd_token')).toBeNull();
  });

  it('should throw error when useAuth is used outside provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => render(<TestComponent />)).toThrow(
      'useAuth must be used within an AuthProvider'
    );

    spy.mockRestore();
  });
});
