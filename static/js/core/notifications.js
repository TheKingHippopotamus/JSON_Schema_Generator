/**
 * Notification Manager - Handles all user notifications and alerts
 * Centralized notification system with different types and animations
 */

import { EventManager } from './events.js';

export class NotificationManager {
    constructor() {
        this.eventManager = null;
        this.notifications = new Map();
        this.notificationQueue = [];
        this.maxNotifications = 5;
        this.defaultDuration = 4000;
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        this.createNotificationContainer();
        
        this.isInitialized = true;
        console.log('NotificationManager initialized');
    }

    setupEventListeners() {
        this.eventManager.on('notification:show', this.handleShowNotification.bind(this));
        this.eventManager.on('notification:hide', this.handleHideNotification.bind(this));
        this.eventManager.on('notification:clear', this.handleClearAllNotifications.bind(this));
    }

    createNotificationContainer() {
        // Create notification container if it doesn't exist
        let container = document.getElementById('notification-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'notification-container';
            container.className = 'notification-container';
            container.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
                pointer-events: none;
            `;
            document.body.appendChild(container);
        }
    }

    handleShowNotification(data) {
        const { message, type = 'info', duration = this.defaultDuration, persistent = false } = data;
        this.show(message, type, duration, persistent);
    }

    handleHideNotification(data) {
        const { id } = data;
        if (id) {
            this.hide(id);
        }
    }

    handleClearAllNotifications() {
        this.clearAll();
    }

    // Main notification methods
    show(message, type = 'info', duration = this.defaultDuration, persistent = false) {
        const id = this.generateId();
        const notification = this.createNotification(id, message, type, duration, persistent);
        
        // Add to container
        const container = document.getElementById('notification-container');
        container.appendChild(notification);
        
        // Store reference
        this.notifications.set(id, {
            element: notification,
            type,
            message,
            duration,
            persistent,
            timestamp: Date.now()
        });
        
        // Animate in
        this.animateIn(notification);
        
        // Auto-hide if not persistent
        if (!persistent && duration > 0) {
            setTimeout(() => {
                this.hide(id);
            }, duration);
        }
        
        // Manage queue if too many notifications
        this.manageNotificationQueue();
        
        return id;
    }

    hide(id) {
        const notificationData = this.notifications.get(id);
        if (!notificationData) return;
        
        const { element } = notificationData;
        
        // Animate out
        this.animateOut(element, () => {
            if (element.parentNode) {
                element.parentNode.removeChild(element);
            }
            this.notifications.delete(id);
        });
    }

    clearAll() {
        this.notifications.forEach((notificationData, id) => {
            this.hide(id);
        });
    }

    // Notification creation
    createNotification(id, message, type, duration, persistent) {
        const notification = document.createElement('div');
        notification.id = `notification-${id}`;
        notification.className = `notification notification-${type}`;
        
        // Get type-specific configuration
        const config = this.getTypeConfig(type);
        
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="fas fa-${config.icon}"></i>
                </div>
                <div class="notification-message">
                    ${message}
                </div>
                ${persistent ? `
                    <div class="notification-close">
                        <button type="button" class="btn-close" aria-label="Close" data-notification-id="${id}"></button>
                    </div>
                ` : ''}
            </div>
            ${duration > 0 && !persistent ? `
                <div class="notification-progress">
                    <div class="notification-progress-bar" style="animation-duration: ${duration}ms;"></div>
                </div>
            ` : ''}
        `;
        
        // Apply styles
        notification.style.cssText = `
            background: ${config.background};
            color: ${config.color};
            border: 1px solid ${config.border};
            border-radius: var(--hippo-border-radius-sm);
            box-shadow: var(--hippo-shadow-lg);
            margin-bottom: 10px;
            min-width: 300px;
            max-width: 400px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            pointer-events: auto;
        `;
        
        // Add close button event listener
        const closeBtn = notification.querySelector('.btn-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.hide(id);
            });
        }
        
        return notification;
    }

    getTypeConfig(type) {
        const configs = {
            success: {
                icon: 'check-circle',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                color: '#ffffff',
                border: '#10b981'
            },
            error: {
                icon: 'exclamation-triangle',
                background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                color: '#ffffff',
                border: '#ef4444'
            },
            warning: {
                icon: 'exclamation-circle',
                background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                color: '#ffffff',
                border: '#f59e0b'
            },
            info: {
                icon: 'info-circle',
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                color: '#ffffff',
                border: '#6366f1'
            }
        };
        
        return configs[type] || configs.info;
    }

    // Animation methods
    animateIn(element) {
        requestAnimationFrame(() => {
            element.style.opacity = '1';
            element.style.transform = 'translateX(0)';
        });
    }

    animateOut(element, callback) {
        element.style.opacity = '0';
        element.style.transform = 'translateX(100%)';
        
        setTimeout(() => {
            if (callback) callback();
        }, 300);
    }

    // Queue management
    manageNotificationQueue() {
        if (this.notifications.size > this.maxNotifications) {
            // Remove oldest notification
            const oldestId = this.getOldestNotificationId();
            if (oldestId) {
                this.hide(oldestId);
            }
        }
    }

    getOldestNotificationId() {
        let oldestId = null;
        let oldestTimestamp = Infinity;
        
        this.notifications.forEach((notificationData, id) => {
            if (notificationData.timestamp < oldestTimestamp) {
                oldestTimestamp = notificationData.timestamp;
                oldestId = id;
            }
        });
        
        return oldestId;
    }

    // Utility methods
    generateId() {
        return 'notification_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    // Convenience methods for different notification types
    success(message, duration = this.defaultDuration) {
        return this.show(message, 'success', duration);
    }

    error(message, duration = this.defaultDuration) {
        return this.show(message, 'error', duration);
    }

    warning(message, duration = this.defaultDuration) {
        return this.show(message, 'warning', duration);
    }

    info(message, duration = this.defaultDuration) {
        return this.show(message, 'info', duration);
    }

    // Persistent notifications (require manual dismissal)
    persistentSuccess(message) {
        return this.show(message, 'success', 0, true);
    }

    persistentError(message) {
        return this.show(message, 'error', 0, true);
    }

    persistentWarning(message) {
        return this.show(message, 'warning', 0, true);
    }

    persistentInfo(message) {
        return this.show(message, 'info', 0, true);
    }

    // Toast-style notifications
    toast(message, type = 'info', duration = 2000) {
        return this.show(message, type, duration);
    }

    // Confirmation-style notifications
    confirm(message, onConfirm, onCancel) {
        const id = this.generateId();
        const notification = document.createElement('div');
        notification.id = `notification-${id}`;
        notification.className = 'notification notification-confirm';
        
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="fas fa-question-circle"></i>
                </div>
                <div class="notification-message">
                    ${message}
                </div>
                <div class="notification-actions">
                    <button class="btn btn-sm btn-success me-2" data-action="confirm">
                        <i class="fas fa-check"></i> Confirm
                    </button>
                    <button class="btn btn-sm btn-secondary" data-action="cancel">
                        <i class="fas fa-times"></i> Cancel
                    </button>
                </div>
            </div>
        `;
        
        // Apply styles
        notification.style.cssText = `
            background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
            color: #ffffff;
            border: 1px solid #6366f1;
            border-radius: var(--hippo-border-radius-sm);
            box-shadow: var(--hippo-shadow-lg);
            margin-bottom: 10px;
            min-width: 300px;
            max-width: 400px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            pointer-events: auto;
        `;
        
        // Add event listeners
        const confirmBtn = notification.querySelector('[data-action="confirm"]');
        const cancelBtn = notification.querySelector('[data-action="cancel"]');
        
        confirmBtn.addEventListener('click', () => {
            this.hide(id);
            if (onConfirm) onConfirm();
        });
        
        cancelBtn.addEventListener('click', () => {
            this.hide(id);
            if (onCancel) onCancel();
        });
        
        // Add to container
        const container = document.getElementById('notification-container');
        container.appendChild(notification);
        
        // Store reference
        this.notifications.set(id, {
            element: notification,
            type: 'confirm',
            message,
            duration: 0,
            persistent: true,
            timestamp: Date.now()
        });
        
        // Animate in
        this.animateIn(notification);
        
        return id;
    }

    // Progress notifications
    progress(message, progress = 0) {
        const id = this.generateId();
        const notification = document.createElement('div');
        notification.id = `notification-${id}`;
        notification.className = 'notification notification-progress';
        
        notification.innerHTML = `
            <div class="notification-content">
                <div class="notification-icon">
                    <i class="fas fa-spinner fa-spin"></i>
                </div>
                <div class="notification-message">
                    ${message}
                </div>
                <div class="notification-progress-container">
                    <div class="progress" style="height: 4px;">
                        <div class="progress-bar" role="progressbar" style="width: ${progress}%"></div>
                    </div>
                </div>
            </div>
        `;
        
        // Apply styles
        notification.style.cssText = `
            background: linear-gradient(135deg, #6366f1 0%, #4f46e5 100%);
            color: #ffffff;
            border: 1px solid #6366f1;
            border-radius: var(--hippo-border-radius-sm);
            box-shadow: var(--hippo-shadow-lg);
            margin-bottom: 10px;
            min-width: 300px;
            max-width: 400px;
            opacity: 0;
            transform: translateX(100%);
            transition: all 0.3s ease;
            pointer-events: auto;
        `;
        
        // Add to container
        const container = document.getElementById('notification-container');
        container.appendChild(notification);
        
        // Store reference
        this.notifications.set(id, {
            element: notification,
            type: 'progress',
            message,
            progress,
            timestamp: Date.now()
        });
        
        // Animate in
        this.animateIn(notification);
        
        return id;
    }

    updateProgress(id, progress, message = null) {
        const notificationData = this.notifications.get(id);
        if (!notificationData) return;
        
        const { element } = notificationData;
        const progressBar = element.querySelector('.progress-bar');
        const messageElement = element.querySelector('.notification-message');
        
        if (progressBar) {
            progressBar.style.width = `${progress}%`;
        }
        
        if (message && messageElement) {
            messageElement.textContent = message;
        }
        
        // Update stored progress
        notificationData.progress = progress;
        if (message) {
            notificationData.message = message;
        }
    }

    // Getter methods
    getActiveNotifications() {
        return Array.from(this.notifications.keys());
    }

    getNotificationCount() {
        return this.notifications.size;
    }

    getNotificationData(id) {
        return this.notifications.get(id);
    }
}
