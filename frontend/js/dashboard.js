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

    document.getElementById('adminSendMessageBtnContainer').innerHTML = `
      <button class="btn btn-sm btn-primary" data-bs-toggle="modal" data-bs-target="#sendMessageModal">
        <i class="bi bi-send me-1"></i> Send Notice
      </button>
    `;
  }

  // Load Messages
  loadMessages(isAdmin);

  // Setup Send Message Form (for Admin)
  const sendMsgForm = document.getElementById('sendMessageForm');
  if (sendMsgForm) {
    sendMsgForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const modalAlert = document.getElementById('modalAlert');
      const submitBtn = document.getElementById('sendMsgSubmitBtn');
      const recipientEmail = document.getElementById('msgRecipientEmail').value.trim();
      const subject = document.getElementById('msgSubject').value.trim();
      const message = document.getElementById('msgBody').value.trim();

      if (!recipientEmail || !message) {
        modalAlert.innerHTML = '<div class="alert alert-warning py-2">Please fill in recipient and message.</div>';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending...';

      try {
        const res = await api.sendMessage(recipientEmail, subject, message);
        if (res.success) {
          modalAlert.innerHTML = '<div class="alert alert-success py-2">Message sent successfully!</div>';
          sendMsgForm.reset();
          setTimeout(() => {
            const modalEl = document.getElementById('sendMessageModal');
            const modal = bootstrap.Modal.getInstance(modalEl);
            if (modal) modal.hide();
            modalAlert.innerHTML = '';
            loadMessages(isAdmin);
          }, 1000);
        }
      } catch (err) {
        modalAlert.innerHTML = `<div class="alert alert-danger py-2">${err.message}</div>`;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      }
    });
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

async function loadMessages(isAdmin) {
  const container = document.getElementById('messagesListContainer');
  if (!container) return;

  try {
    let res;
    if (isAdmin) {
      res = await api.getSentMessages();
      const messages = (res.data && res.data.messages) || [];
      if (messages.length === 0) {
        container.innerHTML = '<div class="text-center py-3 text-muted small">No notices sent yet. Click "Send Notice" above to message employees.</div>';
        return;
      }
      container.innerHTML = `
        <div class="list-group list-group-flush small" style="max-height: 280px; overflow-y: auto;">
          ${messages.map(m => `
            <div class="list-group-item px-0 py-2 border-bottom">
              <div class="d-flex justify-content-between align-items-center">
                <strong class="text-primary">${escapeHtml(m.recipient ? m.recipient.name || m.recipientEmail : m.recipientEmail)}</strong>
                <span class="text-muted" style="font-size: 0.75rem;">${new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <div class="fw-semibold text-dark">${escapeHtml(m.subject)}</div>
              <div class="text-muted text-truncate">${escapeHtml(m.message)}</div>
            </div>
          `).join('')}
        </div>
      `;
    } else {
      res = await api.getMyMessages();
      const messages = (res.data && res.data.messages) || [];
      if (messages.length === 0) {
        container.innerHTML = '<div class="text-center py-3 text-muted small">No messages from Admin yet.</div>';
        return;
      }
      container.innerHTML = `
        <div class="list-group list-group-flush small" style="max-height: 280px; overflow-y: auto;">
          ${messages.map(m => `
            <div class="list-group-item px-0 py-2 border-bottom ${!m.isRead ? 'bg-primary-subtle rounded px-2' : ''}">
              <div class="d-flex justify-content-between align-items-center">
                <strong class="text-primary">From: ${escapeHtml(m.senderName || 'Admin')}</strong>
                <span class="text-muted" style="font-size: 0.75rem;">${new Date(m.createdAt).toLocaleDateString()}</span>
              </div>
              <div class="fw-bold text-dark">${escapeHtml(m.subject)}</div>
              <div class="text-secondary">${escapeHtml(m.message)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }
  } catch (e) {
    container.innerHTML = '<div class="text-danger small py-2">Failed to load messages.</div>';
  }
}

function escapeHtml(str) {
  if (!str) return '';
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
