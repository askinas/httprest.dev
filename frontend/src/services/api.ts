import { Tab } from '../types';

export const apiClient = {
  sendRequest: async (request: Pick<Tab, 'method' | 'url' | 'headers' | 'body'>) => {
    const response = await fetch('http://127.0.0.1:8000/proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        method: request.method,
        url: request.url,
        headers: request.headers.reduce((acc, header) => {
          if (header.enabled) {
            acc[header.key] = header.value;
          }
          return acc;
        }, {} as Record<string, string>),
        body: request.body,
      }),
    });
    return response.json();
  },
};