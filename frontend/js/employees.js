/**
 * Employees List, Search, Filter & Pagination Logic
 */
let currentPage = 1;
const limit = 10;
let deleteTargetId = null;

document.addEventListener('DOMContentLoaded', () => {
  if (!auth.requireAuth()) return;

  // Render navigation
  auth.renderNavbar('employees');

  const isAdmin = auth.isAdmin();

  if (isAdmin) {
    document.getElementById('adminActionContainer').innerHTML = `
      <a href="add-employee.html" class="btn btn-primary d-flex align-items-center gap-2">
        <span>➕</span>
        <span>Add Employee</span>
      </a>
    `;
  }

  // Pre-fill department filter if in query param (e.g. redirected from dashboard)
  const urlParams = new URLSearchParams(window.location.search);
  const deptParam = urlParams.get('department');
  if (deptParam) {
    document.getElementById('departmentFilter').value = deptParam;
  }

  // Event Listeners
  document.getElementById('filterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    currentPage = 1;
    loadEmployees();
  });

  document.getElementById('resetBtn').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('departmentFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('sortFilter').value = 'createdAt-desc';
    currentPage = 1;
    loadEmployees();
  });

  // Confirm delete handler
  document.getElementById('confirmDeleteBtn').addEventListener('click', async () => {
    if (!deleteTargetId) return;

    const modalEl = document.getElementById('deleteModal');
    const modal = bootstrap.Modal.getInstance(modalEl);

    try {
      await api.deleteEmployee(deleteTargetId);
      modal.hide();
      showAlert('Employee deleted successfully', 'success');
      loadEmployees();
    } catch (err) {
      modal.hide();
      showAlert(`Failed to delete employee: ${err.message}`, 'danger');
    }
  });

  // Initial load
  loadEmployees();
});

function showAlert(message, type = 'info') {
  const alertContainer = document.getElementById('alertContainer');
  alertContainer.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
}

async function loadEmployees() {
  const tbody = document.getElementById('employeesTableBody');
  tbody.innerHTML = `
    <tr>
      <td colspan="8" class="text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
        <div class="text-muted small mt-2">Loading employee records...</div>
      </td>
    </tr>
  `;

  const search = document.getElementById('searchInput').value.trim();
  const department = document.getElementById('departmentFilter').value;
  const status = document.getElementById('statusFilter').value;
  const sortVal = document.getElementById('sortFilter').value.split('-');
  const sortBy = sortVal[0] || 'createdAt';
  const sortOrder = sortVal[1] || 'desc';

  try {
    const response = await api.getEmployees({
      page: currentPage,
      limit,
      search,
      department,
      status,
      sortBy,
      sortOrder,
    });

    if (response.success && response.data) {
      renderTable(response.data.employees);
      renderPagination(response.data.pagination);
    }
  } catch (err) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-danger py-4">
          Error loading records: ${err.message}
        </td>
      </tr>
    `;
  }
}

function renderTable(employees) {
  const tbody = document.getElementById('employeesTableBody');
  const isAdmin = auth.isAdmin();

  if (!employees || employees.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-muted py-5">
          <div class="fs-4 mb-2">📂</div>
          <div>No employees match your search or filter criteria.</div>
        </td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = employees
    .map((emp) => {
      const statusBadge =
        emp.status === 'Active'
          ? '<span class="badge badge-active px-2 py-1">Active</span>'
          : '<span class="badge badge-inactive px-2 py-1">Inactive</span>';

      const salaryFormatted = new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
        maximumFractionDigits: 0,
      }).format(emp.salary);

      return `
      <tr>
        <td>
          <span class="badge bg-light text-dark border font-monospace">${emp.employeeId || '-'}</span>
        </td>
        <td>
          <a href="employee-details.html?id=${emp._id}" class="fw-semibold text-decoration-none text-dark hover-primary">
            ${emp.name}
          </a>
        </td>
        <td>
          <div class="small fw-semibold">${emp.email}</div>
          <div class="small text-muted">${emp.phone}</div>
        </td>
        <td>${emp.department}</td>
        <td>${emp.designation}</td>
        <td>${salaryFormatted}</td>
        <td>${statusBadge}</td>
        <td class="text-end">
          <div class="btn-group btn-group-sm">
            <a href="employee-details.html?id=${emp._id}" class="btn btn-outline-secondary" title="View Full Details">
              👁️
            </a>
            ${
              isAdmin
                ? `
              <a href="edit-employee.html?id=${emp._id}" class="btn btn-outline-primary" title="Edit Employee">
                ✏️
              </a>
              <button class="btn btn-outline-danger" onclick="triggerDelete('${emp._id}', '${emp.name}', '${emp.employeeId}')" title="Delete Employee">
                🗑️
              </button>
            `
                : ''
            }
          </div>
        </td>
      </tr>
    `;
    })
    .join('');
}

function renderPagination(pagination) {
  const infoEl = document.getElementById('paginationInfo');
  const controlsEl = document.getElementById('paginationControls');

  if (!pagination) return;

  const { totalRecords, currentPage: page, totalPages, limit: pageLimit } = pagination;
  const start = totalRecords === 0 ? 0 : (page - 1) * pageLimit + 1;
  const end = Math.min(page * pageLimit, totalRecords);

  infoEl.textContent = `Showing ${start} to ${end} of ${totalRecords} entries`;

  if (totalPages <= 1) {
    controlsEl.innerHTML = '';
    return;
  }

  let html = '';

  // Previous
  html += `
    <li class="page-item ${!pagination.hasPrevPage ? 'disabled' : ''}">
      <a class="page-link" href="#" onclick="changePage(${page - 1})">Previous</a>
    </li>
  `;

  // Page numbers
  for (let i = 1; i <= totalPages; i++) {
    if (i === page) {
      html += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
    } else if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      html += `<li class="page-item"><a class="page-link" href="#" onclick="changePage(${i})">${i}</a></li>`;
    } else if (i === page - 2 || i === page + 2) {
      html += `<li class="page-item disabled"><span class="page-link">...</span></li>`;
    }
  }

  // Next
  html += `
    <li class="page-item ${!pagination.hasNextPage ? 'disabled' : ''}">
      <a class="page-link" href="#" onclick="changePage(${page + 1})">Next</a>
    </li>
  `;

  controlsEl.innerHTML = html;
}

function changePage(page) {
  if (page < 1) return;
  currentPage = page;
  loadEmployees();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function triggerDelete(id, name, employeeId) {
  deleteTargetId = id;
  document.getElementById('deleteModalName').textContent = name;
  document.getElementById('deleteModalId').textContent = employeeId;
  const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
  modal.show();
}
