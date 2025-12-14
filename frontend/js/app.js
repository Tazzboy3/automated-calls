/**
 * App Utilities
 * Shared functions for toast notifications, modals, loading states
 */

// ========== TOAST NOTIFICATIONS ==========

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container') || createToastContainer();

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: 'check-circle',
        error: 'x-circle',
        warning: 'alert-triangle',
        info: 'info'
    };

    toast.innerHTML = `
        <i data-lucide="${icons[type]}"></i>
        <span>${message}</span>
    `;

    container.appendChild(toast);

    // Initialize Lucide icons
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Auto remove after 5 seconds
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, 5000);
}

function createToastContainer() {
    const container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
    return container;
}

// ========== LOADING STATE ==========

function showLoading() {
    let overlay = document.getElementById('loading-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.className = 'loading-overlay';
        overlay.innerHTML = '<div class="spinner"></div>';
        document.body.appendChild(overlay);
    }
    overlay.style.display = 'flex';
}

function hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// ========== MODAL FUNCTIONS ==========

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.add('active');
        document.body.style.overflow = 'hidden';
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
    }
}

// Close modal on overlay click
document.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.classList.remove('active');
        document.body.style.overflow = '';
    }
});

// ========== FORMATTING HELPERS ==========

function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function formatPhone(phone) {
    // Format phone number for display
    if (!phone) return '';
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    }
    return phone;
}

function timeAgo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const seconds = Math.floor((now - date) / 1000);

    const intervals = {
        year: 31536000,
        month: 2592000,
        week: 604800,
        day: 86400,
        hour: 3600,
        minute: 60
    };

    for (const [unit, secondsInUnit] of Object.entries(intervals)) {
        const interval = Math.floor(seconds / secondsInUnit);
        if (interval >= 1) {
            return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
    }

    return 'Just now';
}

// ========== STATUS BADGES ==========

function getStatusBadge(status) {
    const badges = {
        pending: '<span class="badge badge-pending">Pending</span>',
        sent: '<span class="badge badge-info">Sent</span>',
        delivered: '<span class="badge badge-success">Delivered</span>',
        read: '<span class="badge badge-success">Read</span>',
        failed: '<span class="badge badge-danger">Failed</span>'
    };
    return badges[status] || `<span class="badge">${status}</span>`;
}

function getChannelBadge(channel) {
    const badges = {
        sms: '<span class="badge badge-info">SMS</span>',
        whatsapp: '<span class="badge badge-success">WhatsApp</span>',
        both: '<span class="badge badge-warning">Both</span>'
    };
    return badges[channel] || `<span class="badge">${channel}</span>`;
}

// ========== AUTH CHECK ==========

function checkAuth() {
    const token = localStorage.getItem('authToken');
    const currentPage = window.location.pathname;

    // If no token and not on login page, redirect
    if (!token && !currentPage.includes('index.html') && currentPage !== '/') {
        window.location.href = 'index.html';
        return false;
    }

    // If has token and on login page, redirect to dashboard
    if (token && (currentPage.includes('index.html') || currentPage === '/')) {
        window.location.href = 'dashboard.html';
        return false;
    }

    return true;
}

function getCurrentUser() {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
}

function logout() {
    api.logout().then(() => {
        window.location.href = 'index.html';
    }).catch(() => {
        // Clear anyway and redirect
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    });
}

// ========== SIDEBAR TOGGLE (MOBILE) ==========

function toggleSidebar() {
    const sidebar = document.querySelector('.sidebar');
    if (sidebar) {
        sidebar.classList.toggle('open');
    }
}

// ========== INITIALIZE PAGE ==========

function initPage() {
    // Check authentication
    checkAuth();

    // Initialize Lucide icons
    if (window.lucide) {
        window.lucide.createIcons();
    }

    // Set active nav link
    const currentPage = window.location.pathname.split('/').pop() || 'dashboard.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        if (link.getAttribute('href') === currentPage) {
            link.classList.add('active');
        }
    });

    // Display user info in sidebar
    const user = getCurrentUser();
    if (user) {
        const userInfo = document.getElementById('user-info');
        if (userInfo) {
            userInfo.textContent = user.email || user.business_name || 'User';
        }
    }
}

// Run on page load
document.addEventListener('DOMContentLoaded', initPage);
