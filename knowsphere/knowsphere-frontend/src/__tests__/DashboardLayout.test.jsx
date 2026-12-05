import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import DashboardLayout from '../layouts/DashboardLayout.jsx';
import { AuthContext } from '../context/AuthContext.jsx';
import { ThemeContext } from '../context/ThemeContext.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import * as conversationService from '../services/conversationService.js';

vi.mock('../services/conversationService.js', () => ({
  listConversations: vi.fn(),
  deleteConversation: vi.fn(),
}));

describe('DashboardLayout', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders chat history items in the sidebar below Settings', async () => {
    conversationService.listConversations.mockResolvedValue([
      { id: 'conv-1', title: 'Q4 Financial Summary', messageCount: 4 },
      { id: 'conv-2', title: 'Refund Policy Notes', messageCount: 2 },
    ]);

    render(
      <MemoryRouter initialEntries={['/chat']}>
        <ThemeContext.Provider value={{ theme: 'light', toggleTheme: vi.fn(), setTheme: vi.fn() }}>
          <ToastProvider>
            <AuthContext.Provider
              value={{
                user: { fullName: 'Alex Rivera', email: 'alex@knowsphere.dev' },
                loading: false,
                logout: vi.fn(),
              }}
            >
              <Routes>
                <Route element={<DashboardLayout />}>
                  <Route path="/chat" element={<div>Chat Canvas</div>} />
                </Route>
              </Routes>
            </AuthContext.Provider>
          </ToastProvider>
        </ThemeContext.Provider>
      </MemoryRouter>
    );

    expect(screen.getByText('Settings')).toBeInTheDocument();
    expect(await screen.findByText('Q4 Financial Summary')).toBeInTheDocument();
    expect(screen.getByText('Refund Policy Notes')).toBeInTheDocument();
  });
});
