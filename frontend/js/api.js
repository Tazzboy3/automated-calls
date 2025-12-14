/**
 * API Client for Missed Call Auto-Responder
 * Handles all HTTP requests to the backend
 */

const API_BASE_URL = 'http://localhost:3000/api/v1';

class ApiClient {
    constructor() {
        this.baseUrl = API_BASE_URL;
    }

    // Get stored auth token
    getToken() {
        return localStorage.getItem('authToken');
    }

    // Set auth token
    setToken(token) {
        localStorage.setItem('authToken', token);
    }

    // Clear auth token
    clearToken() {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
    }

    // Generic request method
    async request(endpoint, options = {}) {
        const url = `${this.baseUrl}${endpoint}`;
        const token = this.getToken();

        const headers = {
            'Content-Type': 'application/json',
            ...options.headers
        };

        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers
            });

            const data = await response.json();

            if (!response.ok) {
                // Handle 401 - Unauthorized
                if (response.status === 401) {
                    this.clearToken();
                    window.location.href = 'index.html';
                    return;
                }
                throw new Error(data.error || 'Request failed');
            }

            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // GET request
    get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    }

    // POST request
    post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    }

    // PUT request
    put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    }

    // PATCH request
    patch(endpoint, data) {
        return this.request(endpoint, {
            method: 'PATCH',
            body: JSON.stringify(data)
        });
    }

    // DELETE request
    delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }

    // ========== AUTH ENDPOINTS ==========

    async register(email, phone, password, businessName) {
        const data = await this.post('/auth/register', {
            email,
            phone_number: phone,
            password,
            business_name: businessName
        });
        // Backend returns 'access_token', not 'token'
        if (data.access_token) {
            this.setToken(data.access_token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }
        return data;
    }

    async login(email, password) {
        const data = await this.post('/auth/login', { email, password });
        // Backend returns 'access_token', not 'token'
        if (data.access_token) {
            this.setToken(data.access_token);
            localStorage.setItem('user', JSON.stringify(data.user));
        }
        return data;
    }

    async logout() {
        try {
            await this.post('/auth/logout', {});
        } finally {
            this.clearToken();
        }
    }

    // ========== USER ENDPOINTS ==========

    getProfile() {
        return this.get('/users/me');
    }

    updateProfile(data) {
        return this.patch('/users/me', data);
    }

    getStats() {
        return this.get('/users/stats');
    }

    getBlockedNumbers() {
        return this.get('/users/blocked-numbers');
    }

    blockNumber(phoneNumber, reason) {
        return this.post('/users/blocked-numbers', { phone_number: phoneNumber, reason });
    }

    unblockNumber(phoneNumber) {
        return this.delete(`/users/blocked-numbers/${encodeURIComponent(phoneNumber)}`);
    }

    // ========== CALLS ENDPOINTS ==========

    getMissedCalls(page = 1, limit = 20) {
        return this.get(`/calls/missed?page=${page}&limit=${limit}`);
    }

    reportMissedCall(callerNumber, callerName, callTime, deviceId) {
        return this.post('/calls/missed', {
            caller_number: callerNumber,
            caller_name: callerName,
            call_time: callTime,
            device_id: deviceId
        });
    }

    // ========== MESSAGES ENDPOINTS ==========

    getMessages(page = 1, limit = 20) {
        return this.get(`/messages?page=${page}&limit=${limit}`);
    }

    getMessage(id) {
        return this.get(`/messages/${id}`);
    }

    resendMessage(id) {
        return this.post(`/messages/${id}/resend`, {});
    }

    // ========== TEMPLATES ENDPOINTS ==========

    getTemplates() {
        return this.get('/templates');
    }

    createTemplate(name, content, channel, isDefault = false) {
        return this.post('/templates', { name, content, channel, is_default: isDefault });
    }

    updateTemplate(id, data) {
        return this.put(`/templates/${id}`, data);
    }

    deleteTemplate(id) {
        return this.delete(`/templates/${id}`);
    }

    previewTemplate(content, variables) {
        return this.post('/templates/preview', { content, variables });
    }
    // ========== CLIENTS ENDPOINTS ==========

    getClients() {
        return this.get('/clients');
    }

    createClient(data) {
        return this.post('/clients', data);
    }

    updateClient(id, data) {
        return this.put(`/clients/${id}`, data);
    }

    deleteClient(id) {
        return this.delete(`/clients/${id}`);
    }
}

// Export singleton instance
const api = new ApiClient();
