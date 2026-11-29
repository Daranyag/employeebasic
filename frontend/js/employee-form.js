/**
 * Add / Edit Employee Form Logic
 */
document.addEventListener('DOMContentLoaded', async () => {
  // Enforce Admin role
  if (!auth.requireAdmin()) return;

  const urlParams = new URLSearchParams(window.location.search);
  const employeeId = urlParams.get('id');
  const isEditMode = !!employeeId;

  // Render navigation
  auth.renderNavbar(isEditMode ? 'employees' : 'add-employee');

  const form = document.getElementById('employeeForm');
  const alertContainer = document.getElementById('alertContainer');
  const submitBtn = document.getElementById('submitBtn');
  const btnText = document.getElementById('btnText');
  const btnSpinner = document.getElementById('btnSpinner');
  const loadingSpinner = document.getElementById('loadingSpinner');
  const formCard = document.getElementById('formCard');

  // If adding, set default joining date to today
  if (!isEditMode) {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('joiningDate').value = today;
  } else {
    // Load existing employee data
    try {
      const response = await api.getEmployeeById(employeeId);
      if (response.success && response.data.employee) {
        const emp = response.data.employee;

        document.getElementById('displayEmpId').textContent = emp.employeeId || emp._id;
        document.getElementById('name').value = emp.name || '';
        document.getElementById('email').value = emp.email || '';
        document.getElementById('phone').value = emp.phone || '';
        document.getElementById('status').value = emp.status || 'Active';
        document.getElementById('department').value = emp.department || '';
        document.getElementById('designation').value = emp.designation || '';
        document.getElementById('salary').value = emp.salary || '';

        if (emp.joiningDate) {
          document.getElementById('joiningDate').value = emp.joiningDate.split('T')[0];
        }

        if (emp.address) {
          document.getElementById('street').value = emp.address.street || '';
          document.getElementById('city').value = emp.address.city || '';
          document.getElementById('state').value = emp.address.state || '';
          document.getElementById('zipCode').value = emp.address.zipCode || '';
        }

        if (loadingSpinner) loadingSpinner.classList.add('d-none');
        if (formCard) formCard.classList.remove('d-none');
      }
    } catch (err) {
      if (loadingSpinner) loadingSpinner.classList.add('d-none');
      showAlert(`Failed to load employee record: ${err.message}`, 'danger');
      return;
    }
  }

  function showAlert(message, type = 'danger') {
    alertContainer.innerHTML = `
      <div class="alert alert-${type} alert-dismissible fade show" role="alert">
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>
    `;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertContainer.innerHTML = '';

    const payload = {
      name: document.getElementById('name').value.trim(),
      email: document.getElementById('email').value.trim(),
      phone: document.getElementById('phone').value.trim(),
      department: document.getElementById('department').value,
      designation: document.getElementById('designation').value.trim(),
      salary: parseFloat(document.getElementById('salary').value),
      joiningDate: document.getElementById('joiningDate').value,
      status: document.getElementById('status').value,
      address: {
        street: document.getElementById('street').value.trim(),
        city: document.getElementById('city').value.trim(),
        state: document.getElementById('state').value.trim(),
        zipCode: document.getElementById('zipCode').value.trim(),
      },
    };

    const passwordVal = document.getElementById('password') ? document.getElementById('password').value.trim() : '';
    if (passwordVal) {
      if (passwordVal.length < 6) {
        showAlert('Assigned password must be at least 6 characters long.', 'warning');
        return;
      }
      payload.password = passwordVal;
    }

    // Client-side quick checks
    if (!payload.name || !payload.email || !payload.phone || !payload.department || !payload.designation || isNaN(payload.salary)) {
      showAlert('Please fill in all mandatory fields with valid values.', 'warning');
      return;
    }

    if (payload.salary < 0) {
      showAlert('Salary must be a positive number.', 'warning');
      return;
    }

    // Submit state
    submitBtn.disabled = true;
    btnText.textContent = isEditMode ? 'Updating...' : 'Saving...';
    btnSpinner.classList.remove('d-none');

    try {
      let res;
      if (isEditMode) {
        res = await api.updateEmployee(employeeId, payload);
      } else {
        res = await api.createEmployee(payload);
      }

      if (res.success) {
        const redirectSelect = document.getElementById('redirectAfterSave');
        const targetPage = redirectSelect ? redirectSelect.value : 'dashboard.html';
        const targetName = targetPage === 'dashboard.html' ? 'Dashboard' : 'Employee Directory';

        showAlert(
          isEditMode
            ? `Employee updated successfully! Redirecting to ${targetName}...`
            : `Employee onboarded successfully! Redirecting to ${targetName}...`,
          'success'
        );
        setTimeout(() => {
          window.location.href = targetPage;
        }, 1200);
      }
    } catch (err) {
      let errMsg = err.message;
      if (err.errors && err.errors.length > 0) {
        errMsg = err.errors.map((e) => e.message).join('<br>');
      }
      showAlert(errMsg, 'danger');
    } finally {
      submitBtn.disabled = false;
      btnText.textContent = isEditMode ? 'Save Changes' : 'Save Employee Record';
      btnSpinner.classList.add('d-none');
    }
  });
});
