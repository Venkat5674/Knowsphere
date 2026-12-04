import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '../pages/LoginPage.jsx';
import { AuthContext } from '../context/AuthContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';

describe('LoginPage', () => {
  it('validates empty fields before calling login', async () => {
    const loginMock = vi.fn();

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={{ user: null, loading: false, login: loginMock }}>
            <LoginPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /please enter both your email address and password/i
    );
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('displays server error when credentials are invalid', async () => {
    const loginMock = vi.fn().mockRejectedValue({ message: 'Invalid email or password.' });

    render(
      <MemoryRouter>
        <ToastProvider>
          <AuthContext.Provider value={{ user: null, loading: false, login: loginMock }}>
            <LoginPage />
          </AuthContext.Provider>
        </ToastProvider>
      </MemoryRouter>
    );

    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: 'user@knowsphere.dev' },
    });
    fireEvent.change(screen.getByLabelText(/password/i), {
      target: { value: 'wrongpass' },
    });
    fireEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('Invalid email or password.');
    });
  });
});
