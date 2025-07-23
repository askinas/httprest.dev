import { Tab, UrlEncodedFormEntry, FormDataEntry } from '../types';
import { useEnvironmentStore } from '../stores/environment';
import { useUIStore } from '../stores/ui';
import { storeToRefs } from 'pinia';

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
    const environmentStore = useEnvironmentStore();
    const { activeEnvironment } = storeToRefs(environmentStore);
    const uiStore = useUIStore();
    const { isOnline } = storeToRefs(uiStore);

    const resolveVariables = (input: string) => {
      if (!activeEnvironment.value) return input;
      let resolved = input;
      for (const key in activeEnvironment.value.variables) {
        const value = activeEnvironment.value.variables[key];
        resolved = resolved.replace(new RegExp(`{{\s*${key}\s*}}`, 'g'), value);
      }
      return resolved;
    };

    const url = resolveVariables(request.url);

/*     let resolvedBody: string | FormDataEntry[] | UrlEncodedFormEntry[] | null = null;
    if (typeof request.body === 'string') {
      resolvedBody = resolveVariables(request.body);
    } else if (Array.isArray(request.body)) {
      resolvedBody = request.body.map(entry => ({
        ...entry,
        key: resolveVariables(entry.key),
        value: resolveVariables(entry.value),
      }));
    } else {
      resolvedBody = request.body;
    } */

    const headers = request.headers.reduce((acc, header) => {
      if (header.enabled) {
        acc[resolveVariables(header.key)] = resolveVariables(header.value);
      }
      return acc;
    }, {} as Record<string, string>);

    let body: string | undefined;
    switch (request.bodyType) {
      case 'raw':
        body = resolveVariables(request.body as string);
        break;
      case 'x-www-form-urlencoded':
        {
          const params = new URLSearchParams();
          if (Array.isArray(request.body)) {
            (request.body as UrlEncodedFormEntry[]).forEach((entry) => {
              if (entry.enabled) {
                params.append(resolveVariables(entry.key), resolveVariables(entry.value));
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
                        params.append(resolveVariables(entry.key), resolveVariables(entry.value as string));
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
  
    if (isOnline.value) {
      const proxyRequestBody = {
        method: request.method,
        url,
        headers,
        body,
      };

      const response = await fetch('https://rjped6vakm3mfmkhkysz2tjmqa0wsqhb.lambda-url.us-east-1.on.aws', {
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
    } else {
      // Offline mode
      const startTime = Date.now();
      
      const fetchOptions: RequestInit = {
        method: request.method,
        headers,
      };

      if (request.method !== 'GET' && request.method !== 'HEAD') {
        fetchOptions.body = body;
      }

      const response = await fetch(url, fetchOptions);
      const endTime = Date.now();

      const responseBody = await response.text();
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      return {
        status: response.status,
        statusText: response.statusText,
        headers: responseHeaders,
        body: responseBody,
        time: endTime - startTime,
        size: new Blob([responseBody]).size,
      };
    }
  },
};