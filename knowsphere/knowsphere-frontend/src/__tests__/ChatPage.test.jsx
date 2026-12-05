import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ChatPage from '../pages/ChatPage.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import ToastContainer from '../components/ToastContainer.jsx';
import * as conversationService from '../services/conversationService.js';
import * as chatService from '../services/chatService.js';
import * as documentService from '../services/documentService.js';

vi.mock('../services/conversationService.js', () => ({
  listConversations: vi.fn(),
  createConversation: vi.fn(),
  deleteConversation: vi.fn(),
}));

vi.mock('../services/chatService.js', () => ({
  getChatMessages: vi.fn(),
  sendChatMessage: vi.fn(),
  clearChatMessages: vi.fn(),
}));

vi.mock('../services/documentService.js', () => ({
  listDocuments: vi.fn(),
}));

describe('ChatPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('sends a question and renders the grounded answer with expandable source citation', async () => {
    conversationService.listConversations.mockResolvedValue([
      { id: 'conv-1', title: 'New Conversation', messageCount: 0, updatedAt: '2026-12-01T10:00:00Z' },
    ]);
    documentService.listDocuments.mockResolvedValue([
      { id: 'doc-1', originalFilename: 'policy.pdf', status: 'COMPLETED' },
    ]);
    chatService.getChatMessages.mockResolvedValue([]);
    chatService.sendChatMessage.mockResolvedValue({
      messageId: 'msg-2',
      conversationId: 'conv-1',
      conversationTitle: 'What is the refund window?',
      answer: 'Refunds are processed within **14 business days**.',
      sources: [
        {
          documentId: 'doc-1',
          documentName: 'policy.pdf',
          chunkId: 'chunk-1',
          pageNumber: 3,
          excerpt: 'Customers may request a full refund within 14 business days of purchase.',
          relevanceScore: 0.92,
        },
      ],
      createdAt: '2026-12-01T10:05:00Z',
    });

    render(
      <MemoryRouter initialEntries={['/chat/conv-1']}>
        <ToastProvider>
          <Routes>
            <Route path="/chat/:conversationId" element={<ChatPage />} />
          </Routes>
          <ToastContainer />
        </ToastProvider>
      </MemoryRouter>
    );

    const textarea = await screen.findByLabelText(/ask a question about your documents/i);
    fireEvent.change(textarea, { target: { value: 'What is the refund window?' } });
    fireEvent.click(screen.getByRole('button', { name: /send message/i }));

    expect(await screen.findByText(/14 business days/i, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(await screen.findByText(/\[1\] policy\.pdf/i, {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByText(/page 3/i)).toBeInTheDocument();

    fireEvent.click(screen.getByText(/\[1\] policy\.pdf/i));
    await waitFor(() => {
      expect(
        screen.getByText(/customers may request a full refund within 14 business days/i)
      ).toBeInTheDocument();
    });
  });
});
