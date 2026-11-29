/**
 * Authentication and Session Management
 */
const auth = {
  /**
   * Save session data
   */
  setSession(token, user) {
    localStorage.setItem(CONFIG.TOKEN_KEY, token);
    localStorage.setItem(CONFIG.USER_KEY, JSON.stringify(user));
  },

  /**
   * Get current token
   */
  getToken() {
    return localStorage.getItem(CONFIG.TOKEN_KEY);
  },

  /**
   * Get current user object
   */
  getUser() {
    const userStr = localStorage.getItem(CONFIG.USER_KEY);
    if (!userStr) return null;
    try {
      return JSON.parse(userStr);
    } catch (e) {
      return null;
    }
  },

  /**
   * Check if user is logged in
   */
  isAuthenticated() {
    return !!this.getToken();
  },

  /**
   * Check if current user has Admin role
   */
  isAdmin() {
    const user = this.getUser();
    return user && user.role === 'Admin';
  },

  /**
   * Clear session and redirect to login
   */
  logout() {
    localStorage.removeItem(CONFIG.TOKEN_KEY);
    localStorage.removeItem(CONFIG.USER_KEY);
    window.location.href = 'index.html';
  },

  /**
   * Enforce authentication on protected pages
   * Call this at the start of protected pages
   */
  requireAuth() {
    if (!this.isAuthenticated()) {
      window.location.href = 'index.html?error=unauthorized';
      return false;
    }
    return true;
  },

  /**
   * Enforce Admin role on admin-only pages (e.g. Add/Edit)
   */
  requireAdmin() {
    if (!this.requireAuth()) return false;
    if (!this.isAdmin()) {
      alert('Access Denied: Admin privileges required.');
      window.location.href = 'dashboard.html';
      return false;
    }
    return true;
  },

  /**
   * Initialize standard navigation bar and role-based visibility
   */
  renderNavbar(activePage = '') {
    const navContainer = document.getElementById('navbar-container');
    if (!navContainer) return;

    const user = this.getUser() || { name: 'User', role: 'User' };
    const isAdmin = this.isAdmin();

    navContainer.innerHTML = `
      <nav class="navbar navbar-expand-lg navbar-dark app-navbar py-2">
        <div class="container-fluid px-4">
          <a class="navbar-brand d-flex align-items-center gap-2" href="dashboard.html">
            <span class="fs-4">👥</span>
            <span>EMS Portal</span>
          </a>
          <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#appNavContent">
            <span class="navbar-toggler-icon"></span>
          </button>
          
          <div class="collapse navbar-collapse" id="appNavContent">
            <ul class="navbar-nav me-auto mb-2 mb-lg-0">
              <li class="nav-item">
                <a class="nav-link ${activePage === 'dashboard' ? 'active' : ''}" href="dashboard.html">Dashboard</a>
              </li>
              <li class="nav-item">
                <a class="nav-link ${activePage === 'employees' ? 'active' : ''}" href="employees.html">Employees</a>
              </li>
              ${
                isAdmin
                  ? `<li class="nav-item">
                      <a class="nav-link ${activePage === 'add-employee' ? 'active' : ''}" href="add-employee.html">+ Add Employee</a>
                    </li>`
                  : ''
              }
            </ul>

            <div class="d-flex align-items-center gap-3">
              <div class="text-light small text-end d-none d-md-block">
                <div class="fw-bold">${user.name || user.email}</div>
                <span class="badge ${isAdmin ? 'bg-primary' : 'bg-secondary'}">${user.role}</span>
              </div>
              <button class="btn btn-outline-danger btn-sm" id="logoutBtn" onclick="auth.logout()">
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>
    `;
  },
};
