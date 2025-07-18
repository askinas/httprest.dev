import { Tab, UrlEncodedFormEntry, FormDataEntry } from '../types';

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    // Return only the base64 part
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });

export const apiClient = {
  sendRequest: async (request: Tab) => {
    let body: string | undefined;
    const headers = request.headers.reduce((acc, header) => {
      if (header.enabled) {
        acc[header.key] = header.value;
      }
      return acc;
    }, {} as Record<string, string>);

    switch (request.bodyType) {
      case 'raw':
        body = request.body as string;
        break;
      case 'x-www-form-urlencoded':
        {
          const params = new URLSearchParams();
          if (Array.isArray(request.body)) {
            (request.body as UrlEncodedFormEntry[]).forEach((entry) => {
              if (entry.enabled) {
                params.append(entry.key, entry.value);
              }
            });
          }
          body = params.toString();
          if (!headers['Content-Type']) {
            headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
          }
        }
        break;
      case 'form-data':
        {
            const formDataEntries = request.body as FormDataEntry[];
            if (formDataEntries.some(e => e.type === 'file')) {
                throw new Error("File uploads via form-data are not supported by the current proxy implementation.");
            }
            const params = new URLSearchParams();
            if (Array.isArray(request.body)) {
                (request.body as FormDataEntry[]).forEach((entry) => {
                    if (entry.enabled) {
                        params.append(entry.key, entry.value as string);
                    }
                });
            }
            body = params.toString();
            if (!headers['Content-Type']) {
                headers['Content-Type'] = 'application/x-www-form-urlencoded;charset=UTF-8';
            }
        }
        break;
      case 'binary':
        if (request.body instanceof File) {
          body = await fileToBase64(request.body);
          if (!headers['Content-Type']) {
            headers['Content-Type'] = request.body.type;
          }
        }
        break;
    }

    const proxyRequestBody = {
      method: request.method,
      url: request.url,
      headers,
      body,
    };

    const response = await fetch('http://127.0.0.1:8000/proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(proxyRequestBody),
    });
    
    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Proxy request failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    return response.json();
  },
};