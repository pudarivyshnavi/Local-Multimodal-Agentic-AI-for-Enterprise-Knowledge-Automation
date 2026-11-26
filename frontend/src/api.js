import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:8000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const api = {
  listDocuments: async () => {
    const response = await apiClient.get('/documents');
    return response.data;
  },

  // Permissions
  getPendingPermissions: async () => {
    const response = await apiClient.get('/permissions/pending');
    return response.data;
  },

  resolvePermission: async (taskId, approved) => {
    const response = await apiClient.post('/permissions/approve', {
      task_id: taskId,
      approved,
    });
    return response.data;
  },

  // File Upload
  uploadFiles: async (files) => {
  const form = new FormData();

  const selectedFiles = Array.from(files?.files ?? files ?? []);

  selectedFiles.forEach((file) => {
    if (file instanceof File) {
      form.append('files', file, file.name);
    }
  });

  if (!form.has('files')) {
    throw new Error('No valid files selected for upload.');
  }

  const response = await fetch(`${API_BASE_URL}/upload`, {
    method: 'POST',
    body: form,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.detail
        ? JSON.stringify(data.detail)
        : `Upload failed: ${response.status}`
    );
  }

  return data;
},

  // ChromaDB Ingest
  ingestDocuments: async ({
    filePaths = [],
    documentIds = [],
    workspacePath = null,
    domain = 'General',
  }) => {
    const response = await apiClient.post('/ingest', {
      file_paths: filePaths,
      document_ids: documentIds,
      workspace_path: workspacePath,
      domain,
    });

    return response.data;
  },

  // Blocking Process
  processTask: async (query, filePaths = [], history = []) => {
    const response = await apiClient.post('/process', {
      query,
      file_paths: filePaths,
      history,
    });

    return response.data;
  },

  // SSE Streaming
  streamTask: (
    query,
    history = [],
    filePaths = [],
    activeDocumentIds = [],
    useActiveDocuments = true,
    onToken,
    onDone,
    onError
  ) => {
    const abortController = new AbortController();

    (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/stream`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query,
            history,
            file_paths: filePaths,
            active_document_ids: activeDocumentIds,
            use_active_documents: useActiveDocuments,
          }),
          signal: abortController.signal,
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `Server error ${response.status}: ${errorText}`
          );
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();

          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split(/\r?\n\r?\n/);
          buffer = parts.pop() ?? '';

          for (const part of parts) {
            if (!part.trim()) continue;

            const lines = part.split(/\r?\n/);

            for (const line of lines) {
              if (!line.startsWith('data:')) continue;

              const payload = line.slice(5).trim();

              if (!payload) continue;

              if (payload === '[DONE]') {
                onDone && onDone();
                return;
              }

              try {
                const parsed = JSON.parse(payload);

                if (parsed.token) {
                  onToken && onToken(parsed.token);
                }

                if (parsed.error) {
                  onError && onError(parsed.error);
                  return;
                }
              } catch (_) {
                if (payload) {
                  onToken && onToken(payload);
                }
              }
            }
          }
        }

        onDone && onDone();

      } catch (err) {
        if (err.name === 'AbortError') return;

        onError && onError(err.message || String(err));
      }
    })();

    return () => abortController.abort();
  },

  // Delete document
  deleteDocument: async (documentId) => {
    const response = await apiClient.delete(
      `/documents/${documentId}`
    );

    return response.data;
  },
};

// SSE URL
export const SSE_URL = `${API_BASE_URL}/stream`;