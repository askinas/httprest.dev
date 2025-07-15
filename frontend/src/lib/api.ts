// API client for communicating with the backend proxy
const API_BASE_URL = 'http://localhost:8000';

export interface ProxyRequest {
  method: string;
  url: string;
  headers: Record<string, string>;
  body?: string;
}

export interface ProxyResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
  size: number;
  time: number;
}

export interface ApiError extends Error {
  status?: number;
  isNetworkError?: boolean;
  isOffline?: boolean;
  originalRequest?: ProxyRequest;
}

export class ApiClient {
  private baseUrl: string;
  private requestQueue: Array<{
    request: ProxyRequest;
    timestamp: number;
    resolve: (value: ProxyResponse) => void;
    reject: (reason: any) => void;
  }> = [];

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  async makeRequest(request: ProxyRequest): Promise<ProxyResponse> {
    const startTime = Date.now();
    
    try {
      const response = await fetch(`${this.baseUrl}/proxy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const error = new Error(`HTTP error! status: ${response.status}`) as ApiError;
        error.status = response.status;
        error.originalRequest = request;
        throw error;
      }

      const data: ProxyResponse = await response.json();
      
      // Add actual time taken
      data.time = Date.now() - startTime;
      
      return data;
    } catch (error) {
      console.error('API request failed:', error);
      
      // Check if it's a network error
      const isNetworkError = error instanceof TypeError && error.message.includes('fetch');
      const isOffline = !navigator.onLine;
      
      // Create enhanced error
      const apiError = error as ApiError;
      apiError.isNetworkError = isNetworkError;
      apiError.isOffline = isOffline;
      apiError.originalRequest = request;
      
      // If offline or network error, queue the request for background sync
      if (isOffline || isNetworkError) {
        await this.queueRequestForOfflineSync(request);
      }
      
      throw apiError;
    }
  }

  /**
   * Queue a failed request for background sync
   */
  private async queueRequestForOfflineSync(request: ProxyRequest): Promise<void> {
    try {
      // Dynamic import to avoid circular dependencies
      const { useOfflineStore } = await import('@/stores/offlineStore');
      const offlineStore = useOfflineStore();
      
      const offlineRequest = {
        url: `${this.baseUrl}/proxy`,
        method: 'POST',
        headers: [
          ['Content-Type', 'application/json'],
          ...Object.entries(request.headers)
        ] as [string, string][],
        body: JSON.stringify(request),
        timestamp: Date.now(),
        retryCount: 0
      };
      
      offlineStore.queueFailedRequest(offlineRequest);
      
      console.log('Request queued for offline sync:', request);
    } catch (error) {
      console.error('Failed to queue request for offline sync:', error);
    }
  }

  /**
   * Retry a queued request
   */
  async retryRequest(request: ProxyRequest): Promise<ProxyResponse> {
    return this.makeRequest(request);
  }

  /**
   * Check if API is available
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return response.ok;
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  }

  /**
   * Get API connection status
   */
  async getConnectionStatus(): Promise<{
    isOnline: boolean;
    isApiAvailable: boolean;
    latency: number;
  }> {
    const startTime = Date.now();
    const isOnline = navigator.onLine;
    
    if (!isOnline) {
      return {
        isOnline: false,
        isApiAvailable: false,
        latency: 0
      };
    }
    
    try {
      const isApiAvailable = await this.healthCheck();
      const latency = Date.now() - startTime;
      
      return {
        isOnline,
        isApiAvailable,
        latency
      };
    } catch (error) {
      return {
        isOnline,
        isApiAvailable: false,
        latency: Date.now() - startTime
      };
    }
  }

  /**
   * Process queued requests when back online
   */
  async processQueue(): Promise<void> {
    if (this.requestQueue.length === 0) return;
    
    console.log(`Processing ${this.requestQueue.length} queued requests`);
    
    const queue = [...this.requestQueue];
    this.requestQueue = [];
    
    for (const queuedItem of queue) {
      try {
        const response = await this.makeRequest(queuedItem.request);
        queuedItem.resolve(response);
      } catch (error) {
        queuedItem.reject(error);
      }
    }
  }

  /**
   * Clear the request queue
   */
  clearQueue(): void {
    this.requestQueue.forEach(item => {
      item.reject(new Error('Request queue cleared'));
    });
    this.requestQueue = [];
  }

  /**
   * Get queue status
   */
  getQueueStatus(): {
    length: number;
    oldestRequestTime: number | null;
  } {
    return {
      length: this.requestQueue.length,
      oldestRequestTime: this.requestQueue.length > 0
        ? Math.min(...this.requestQueue.map(item => item.timestamp))
        : null
    };
  }
}

// Create a singleton instance
export const apiClient = new ApiClient();