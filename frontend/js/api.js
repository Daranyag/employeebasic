/**
 * API Service
 * Centralized fetch client handling JWT injection, response parsing, and error normalization.
 */
const api = {
  /**
   * General fetch wrapper
   */
  async request(endpoint, options = {}) {
    const url = `${CONFIG.API_BASE_URL}${endpoint}`;
    const token = localStorage.getItem(CONFIG.TOKEN_KEY);

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json().catch(() => ({}));

      // Handle 401 Unauthorized / Token Expiration
      if (response.status === 401) {
        // Clear expired auth session
        localStorage.removeItem(CONFIG.TOKEN_KEY);
        localStorage.removeItem(CONFIG.USER_KEY);

        // Redirect to login if not already on the login page
        if (!window.location.pathname.endsWith('index.html') && window.location.pathname !== '/') {
          window.location.href = 'index.html?error=session_expired';
        }
      }

      if (!response.ok) {
        const error = new Error(data.message || 'An error occurred during request');
        error.status = response.status;
        error.errors = data.errors || [];
        error.data = data;
        throw error;
      }

      return data;
    } catch (err) {
      // Re-throw so caller can display specific validation or status error
      throw err;
    }
  },

  // Auth Endpoints
  login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
  },

  getProfile() {
    return this.request('/auth/profile', {
      method: 'GET',
    });
  },

  // Employee Endpoints
  getDashboardStats() {
    return this.request('/employees/dashboard/stats', {
      method: 'GET',
    });
  },

  getEmployees(params = {}) {
    const query = new URLSearchParams();
    Object.keys(params).forEach((key) => {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        query.append(key, params[key]);
      }
    });
    const queryString = query.toString() ? `?${query.toString()}` : '';
    return this.request(`/employees${queryString}`, {
      method: 'GET',
    });
  },

  getEmployeeById(id) {
    return this.request(`/employees/${id}`, {
      method: 'GET',
    });
  },

  createEmployee(payload) {
    return this.request('/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEmployee(id, payload) {
    return this.request(`/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteEmployee(id) {
    return this.request(`/employees/${id}`, {
      method: 'DELETE',
    });
  },
};
