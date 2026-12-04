import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import DocumentsPage from '../pages/DocumentsPage.jsx';
import { ToastProvider } from '../context/ToastContext.jsx';
import ToastContainer from '../components/ToastContainer.jsx';
import * as documentService from '../services/documentService.js';

vi.mock('../services/documentService.js', () => ({
  listDocuments: vi.fn(),
  uploadDocument: vi.fn(),
  deleteDocument: vi.fn(),
  retryDocument: vi.fn(),
}));

describe('DocumentsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders uploaded documents with status and chunk count', async () => {
    documentService.listDocuments.mockResolvedValue([
      {
        id: 'doc-1',
        originalFilename: 'handbook.pdf',
        fileType: 'PDF',
        fileSize: 204800,
        status: 'COMPLETED',
        totalChunks: 14,
        processingError: null,
        createdAt: '2026-12-01T10:00:00Z',
      },
    ]);

    render(
      <MemoryRouter>
        <ToastProvider>
          <DocumentsPage />
          <ToastContainer />
        </ToastProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('handbook.pdf')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText(/14 chunks/i)).toBeInTheDocument();
  });

  it('rejects unsupported file extensions before calling upload API', async () => {
    documentService.listDocuments.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <ToastProvider>
          <DocumentsPage />
          <ToastContainer />
        </ToastProvider>
      </MemoryRouter>
    );

    const input = await screen.findByLabelText(/choose pdf or docx file/i);
    const invalidFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.change(input, { target: { files: [invalidFile] } });

    await waitFor(() => {
      expect(screen.getByText(/unsupported file format/i)).toBeInTheDocument();
    });
    expect(documentService.uploadDocument).not.toHaveBeenCalled();
  });
});
