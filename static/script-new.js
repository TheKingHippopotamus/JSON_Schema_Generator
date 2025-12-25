/**
 * Hippo Schema Generator - Main Entry Point
 * Modular architecture with ES6 modules
 */

// Import all core modules
import { HippoApp } from './js/core/app.js';

// Initialize the application
document.addEventListener('DOMContentLoaded', async () => {
    try {
        // Create global app instance
        window.hippoApp = new HippoApp();
        
        // Initialize the application
        await window.hippoApp.init();
        
        console.log('Hippo Schema Generator loaded successfully');
        
    } catch (error) {
        console.error('Failed to initialize Hippo Schema Generator:', error);
        
        // Show fallback error message
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger';
        errorDiv.innerHTML = `
            <h4>Application Error</h4>
            <p>Failed to initialize the application. Please refresh the page or check the console for more details.</p>
            <p><strong>Error:</strong> ${error.message}</p>
        `;
        
        // Insert error message at the top of the page
        const container = document.querySelector('.container-fluid');
        if (container) {
            container.insertBefore(errorDiv, container.firstChild);
        }
    }
});

// Global utility functions for backward compatibility
window.HippoUtils = {
    formatFileSize: (bytes) => {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    },
    
    isValidUrl: (string) => {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    },
    
    generateId: () => {
        return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },
    
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },
    
    throttle: (func, limit) => {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
};

// Export for module usage
export { HippoApp };
