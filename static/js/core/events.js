/**
 * Event Manager - Centralized event handling system
 * Manages all application events and communication between modules
 */

export class EventManager {
    constructor() {
        this.events = new Map();
        this.globalListeners = new Map();
        this.isInitialized = false;
    }

    init() {
        if (this.isInitialized) return;
        
        // Setup global keyboard shortcuts
        document.addEventListener('keydown', this.handleGlobalKeyboard.bind(this));
        
        // Setup global click handlers
        document.addEventListener('click', this.handleGlobalClick.bind(this));
        
        this.isInitialized = true;
        console.log('EventManager initialized');
    }

    // Event subscription
    on(eventName, callback, context = null) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, []);
        }
        
        this.events.get(eventName).push({
            callback,
            context,
            once: false
        });
    }

    // One-time event subscription
    once(eventName, callback, context = null) {
        if (!this.events.has(eventName)) {
            this.events.set(eventName, []);
        }
        
        this.events.get(eventName).push({
            callback,
            context,
            once: true
        });
    }

    // Event emission
    emit(eventName, data = null) {
        if (!this.events.has(eventName)) {
            return;
        }

        const listeners = this.events.get(eventName);
        const toRemove = [];

        listeners.forEach((listener, index) => {
            try {
                if (listener.context) {
                    listener.callback.call(listener.context, data);
                } else {
                    listener.callback(data);
                }

                if (listener.once) {
                    toRemove.push(index);
                }
            } catch (error) {
                console.error(`Error in event listener for ${eventName}:`, error);
            }
        });

        // Remove one-time listeners
        toRemove.reverse().forEach(index => {
            listeners.splice(index, 1);
        });

        // Clean up empty event arrays
        if (listeners.length === 0) {
            this.events.delete(eventName);
        }
    }

    // Remove event listener
    off(eventName, callback) {
        if (!this.events.has(eventName)) {
            return;
        }

        const listeners = this.events.get(eventName);
        const filteredListeners = listeners.filter(listener => listener.callback !== callback);
        
        if (filteredListeners.length === 0) {
            this.events.delete(eventName);
        } else {
            this.events.set(eventName, filteredListeners);
        }
    }

    // Remove all listeners for an event
    removeAllListeners(eventName) {
        this.events.delete(eventName);
    }

    // Global keyboard handler
    handleGlobalKeyboard(event) {
        // Ctrl/Cmd + Enter to submit form
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            this.emit('keyboard:submit', event);
        }
        
        // Escape to clear results
        if (event.key === 'Escape') {
            this.emit('keyboard:escape', event);
        }
        
        // Enter in search input
        if (event.key === 'Enter' && event.target.id === 'searchInput') {
            this.emit('search:submit', event);
        }
    }

    // Global click handler
    handleGlobalClick(event) {
        // Handle dynamic button clicks
        if (event.target.matches('[data-action]')) {
            const action = event.target.getAttribute('data-action');
            this.emit(`action:${action}`, event);
        }
        
        // Handle modal dismissals
        if (event.target.matches('.btn-close, [data-bs-dismiss="modal"]')) {
            this.emit('modal:dismiss', event);
        }
    }

    // Utility methods
    hasListeners(eventName) {
        return this.events.has(eventName) && this.events.get(eventName).length > 0;
    }

    getListenerCount(eventName) {
        return this.events.has(eventName) ? this.events.get(eventName).length : 0;
    }

    getAllEventNames() {
        return Array.from(this.events.keys());
    }

    // Debug method
    debug() {
        console.log('Event Manager Debug Info:');
        console.log('Active Events:', this.getAllEventNames());
        this.events.forEach((listeners, eventName) => {
            console.log(`${eventName}: ${listeners.length} listeners`);
        });
    }
}
