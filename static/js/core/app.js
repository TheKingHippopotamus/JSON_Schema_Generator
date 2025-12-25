/**
 * Hippo Schema Generator - Main Application Module
 * Professional modular architecture
 */

import { EventManager } from './events.js';
import { UIManager } from './ui.js';
import { SchemaManager } from './schema.js';
import { GraphManager } from './graphs.js';
import { SearchManager } from './search.js';
import { NotificationManager } from './notifications.js';
import { ValidationManager } from './validation.js';

class HippoApp {
    constructor() {
        this.eventManager = new EventManager();
        this.uiManager = new UIManager();
        this.schemaManager = new SchemaManager();
        this.graphManager = new GraphManager();
        this.searchManager = new SearchManager();
        this.notificationManager = new NotificationManager();
        this.validationManager = new ValidationManager();
        
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        try {
            // Initialize all managers
            await Promise.all([
                this.eventManager.init(),
                this.uiManager.init(),
                this.schemaManager.init(),
                this.graphManager.init(),
                this.searchManager.init(),
                this.notificationManager.init(),
                this.validationManager.init()
            ]);

            // Setup cross-module communication
            this.setupModuleCommunication();
            
            // Load initial data
            await this.loadInitialData();
            
            this.isInitialized = true;
            console.log('Hippo Schema Generator initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize application:', error);
            this.notificationManager.show('Failed to initialize application', 'error');
        }
    }

    setupModuleCommunication() {
        // Schema events
        this.eventManager.on('schema:loaded', (data) => {
            this.uiManager.updateSchemaViewer(data);
            this.graphManager.setCurrentSchema(data);
            this.validationManager.setCurrentSchema(data);
        });

        this.eventManager.on('schema:saved', (data) => {
            this.notificationManager.show('Schema saved successfully!', 'success');
            this.schemaManager.refreshSchemas();
        });

        // Search events
        this.eventManager.on('search:performed', (results) => {
            this.uiManager.displaySearchResults(results);
        });

        // Graph events
        this.eventManager.on('graph:generated', (graphData) => {
            this.uiManager.updateGraphInfo(graphData);
        });

        // Validation events
        this.eventManager.on('validation:completed', (results) => {
            this.uiManager.displayValidationResults(results);
        });
    }

    async loadInitialData() {
        try {
            await this.schemaManager.loadSchemas();
        } catch (error) {
            console.error('Error loading initial data:', error);
        }
    }

    // Public API methods
    getSchemaManager() {
        return this.schemaManager;
    }

    getGraphManager() {
        return this.graphManager;
    }

    getSearchManager() {
        return this.searchManager;
    }

    getNotificationManager() {
        return this.notificationManager;
    }

    getValidationManager() {
        return this.validationManager;
    }
}

// Initialize app when DOM is ready
document.addEventListener('DOMContentLoaded', async () => {
    window.hippoApp = new HippoApp();
    await window.hippoApp.init();
});

export { HippoApp };
