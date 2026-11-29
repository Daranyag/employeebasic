/**
 * Dashboard Logic
 */
document.addEventListener('DOMContentLoaded', async () => {
  if (!auth.requireAuth()) return;

  // Render navigation
  auth.renderNavbar('dashboard');

  const user = auth.getUser();
  const isAdmin = auth.isAdmin();

  // Personalize welcome
  const welcomeHeading = document.getElementById('welcomeHeading');
  if (user && user.name) {
    welcomeHeading.textContent = `Welcome back, ${user.name}!`;
  }

  // Set role display
  document.getElementById('statRole').textContent = user ? user.role : 'User';
  document.getElementById('statRoleDesc').textContent = isAdmin
    ? 'Full Administrative Privileges'
    : 'Read-only directory access';

  // Admin controls
  if (isAdmin) {
    document.getElementById('adminActionContainer').innerHTML = `
      <a href="add-employee.html" class="btn btn-primary d-flex align-items-center gap-2">
        <span>➕</span>
        <span>Add New Employee</span>
      </a>
    `;

    document.getElementById('adminQuickActions').innerHTML = `
      <a href="add-employee.html" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center py-3">
        <div>
          <div class="fw-semibold text-primary">+ Onboard New Employee</div>
          <small class="text-muted">Register staff with auto-assigned employee ID</small>
        </div>
        <span>➡️</span>
      </a>
    `;
  }

  const alertContainer = document.getElementById('alertContainer');
  const loadingSpinner = document.getElementById('loadingSpinner');
  const dashboardContent = document.getElementById('dashboardContent');

  try {
    const response = await api.getDashboardStats();
    if (response.success && response.data) {
      const { totalEmployees, activeEmployees, inactiveEmployees, departmentSummary } =
        response.data;

      document.getElementById('statTotal').textContent = totalEmployees;
      document.getElementById('statActive').textContent = activeEmployees;
      document.getElementById('statInactive').textContent = inactiveEmployees;

      // Render department table
      const deptTbody = document.getElementById('departmentTableBody');
      if (departmentSummary && departmentSummary.length > 0) {
        deptTbody.innerHTML = departmentSummary
          .map(
            (dept) => `
          <tr>
            <td>
              <span class="fw-semibold text-dark">${dept.department || 'Unassigned'}</span>
            </td>
            <td>
              <span class="badge bg-secondary-subtle text-secondary fs-6 px-2 py-1">${dept.count}</span>
            </td>
            <td class="text-end">
              <a href="employees.html?department=${encodeURIComponent(dept.department)}" class="btn btn-sm btn-outline-secondary">
                Filter
              </a>
            </td>
          </tr>
        `
          )
          .join('');
      } else {
        deptTbody.innerHTML = `
          <tr>
            <td colspan="3" class="text-center text-muted py-4">No employees registered yet.</td>
          </tr>
        `;
      }

      loadingSpinner.classList.add('d-none');
      dashboardContent.classList.remove('d-none');
    }
  } catch (err) {
    loadingSpinner.classList.add('d-none');
    alertContainer.innerHTML = `
      <div class="alert alert-danger" role="alert">
        Failed to load dashboard metrics: ${err.message}
      </div>
    `;
  }
});
