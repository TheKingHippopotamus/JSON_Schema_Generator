/**
 * UI Manager - Handles all user interface interactions and updates
 * Centralized UI state management and DOM manipulation
 */

import { EventManager } from './events.js';

export class UIManager {
    constructor() {
        this.eventManager = null;
        this.currentSchema = null;
        this.currentView = 'view';
        this.isLoading = false;
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        this.setupFormValidation();
        this.setupTooltips();
        
        this.isInitialized = true;
        console.log('UIManager initialized');
    }

    setupEventListeners() {
        // Form submissions
        const endpointsForm = document.getElementById('endpointsForm');
        const urlsForm = document.getElementById('urlsForm');
        
        if (endpointsForm) {
            endpointsForm.addEventListener('submit', this.handleEndpointsSubmit.bind(this));
        }
        
        if (urlsForm) {
            urlsForm.addEventListener('submit', this.handleUrlsSubmit.bind(this));
        }

        // Schema editor events
        this.setupSchemaEditorEvents();
        
        // Search events
        this.setupSearchEvents();
        
        // Button events
        this.setupButtonEvents();
        
        // Tab events
        this.setupTabEvents();
        
        // Module communication events
        this.setupModuleEventListeners();
    }
    
    setupModuleEventListeners() {
        // Schema list updates
        this.eventManager.on('schema:listUpdated', this.handleSchemaListUpdate.bind(this));
        
        // Loading state events
        this.eventManager.on('ui:showLoading', this.showLoading.bind(this));
        this.eventManager.on('ui:hideLoading', this.hideLoading.bind(this));
        
        // Schema view events
        this.eventManager.on('schema:view', this.handleViewSchema.bind(this));
        this.eventManager.on('schema:download', this.handleDownloadSchema.bind(this));
        this.eventManager.on('schema:delete', this.handleDeleteSchema.bind(this));
    }
    
    handleViewSchema(filename) {
        // This will be handled by SchemaManager
        console.log('View schema:', filename);
    }
    
    handleDownloadSchema(filename) {
        // This will be handled by SchemaManager
        console.log('Download schema:', filename);
    }
    
    handleDeleteSchema(filename) {
        // This will be handled by SchemaManager
        console.log('Delete schema:', filename);
    }

    setupSchemaEditorEvents() {
        const saveBtn = document.getElementById('saveSchema');
        const resetBtn = document.getElementById('resetSchema');
        const formatBtn = document.getElementById('formatSchema');
        const copyBtn = document.getElementById('copySchema');
        const validateBtn = document.getElementById('validateSchema');

        if (saveBtn) {
            saveBtn.addEventListener('click', this.handleSaveSchema.bind(this));
        }
        
        if (resetBtn) {
            resetBtn.addEventListener('click', this.handleResetSchema.bind(this));
        }
        
        if (formatBtn) {
            formatBtn.addEventListener('click', this.handleFormatSchema.bind(this));
        }
        
        if (copyBtn) {
            copyBtn.addEventListener('click', this.handleCopySchema.bind(this));
        }
        
        if (validateBtn) {
            validateBtn.addEventListener('click', this.handleValidateSchema.bind(this));
        }
    }

    setupSearchEvents() {
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    this.eventManager.emit('search:submit');
                }
            });
        }
    }

    setupButtonEvents() {
        const refreshBtn = document.getElementById('refreshSchemas');
        const clearBtn = document.getElementById('clearAllSchemas');
        
        if (refreshBtn) {
            refreshBtn.addEventListener('click', this.handleRefreshSchemas.bind(this));
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', this.handleClearSchemas.bind(this));
        }
    }

    setupTabEvents() {
        const tabButtons = document.querySelectorAll('[data-bs-toggle="tab"]');
        tabButtons.forEach(button => {
            button.addEventListener('shown.bs.tab', (e) => {
                const target = e.target.getAttribute('data-bs-target');
                this.currentView = target.replace('#', '').replace('-pane', '');
                this.eventManager.emit('ui:tabChanged', { view: this.currentView });
            });
        });
    }

    setupFormValidation() {
        const symbolInput = document.getElementById('symbol');
        const urlsInput = document.getElementById('urlsInput');
        
        if (symbolInput) {
            symbolInput.addEventListener('input', this.validateSymbol.bind(this));
        }
        
        if (urlsInput) {
            urlsInput.addEventListener('input', this.validateUrls.bind(this));
        }
    }

    setupTooltips() {
        const tooltips = [
            { selector: '#symbol', title: 'Enter a stock symbol (e.g., AAPL, MSFT, GOOGL)' },
            { selector: '#endpointsFile', title: 'Choose which endpoints configuration to use' },
            { selector: '#urlsInput', title: 'Enter one URL per line. Each URL will generate a schema.' },
            { selector: '#searchInput', title: 'Search schemas by ID, URL, domain, or tags' }
        ];
        
        tooltips.forEach(tooltip => {
            const element = document.querySelector(tooltip.selector);
            if (element) {
                element.setAttribute('title', tooltip.title);
                element.setAttribute('data-bs-toggle', 'tooltip');
            }
        });
    }

    // Form validation methods
    validateSymbol(event) {
        const input = event.target;
        const value = input.value.trim().toUpperCase();
        
        if (value && !/^[A-Z]{1,5}$/.test(value)) {
            this.showFieldError(input, 'Symbol must be 1-5 uppercase letters');
        } else {
            this.hideFieldError(input);
        }
    }

    validateUrls(event) {
        const input = event.target;
        const urls = input.value.split('\n').filter(url => url.trim() !== '');
        const invalidUrls = urls.filter(url => !this.isValidUrl(url.trim()));
        
        if (invalidUrls.length > 0) {
            this.showFieldError(input, `Invalid URLs: ${invalidUrls.length} found`);
        } else {
            this.hideFieldError(input);
        }
    }

    isValidUrl(string) {
        try {
            new URL(string);
            return true;
        } catch (_) {
            return false;
        }
    }

    showFieldError(field, message) {
        this.hideFieldError(field);
        const errorDiv = document.createElement('div');
        errorDiv.className = 'invalid-feedback';
        errorDiv.textContent = message;
        field.parentNode.appendChild(errorDiv);
        field.classList.add('is-invalid');
    }

    hideFieldError(field) {
        const errorDiv = field.parentNode.querySelector('.invalid-feedback');
        if (errorDiv) {
            errorDiv.remove();
        }
        field.classList.remove('is-invalid');
    }

    // Form submission handlers
    async handleEndpointsSubmit(event) {
        event.preventDefault();
        
        const formData = new FormData(event.target);
        const data = {
            endpoints_file: formData.get('endpoints_file'),
            symbol: formData.get('symbol').trim().toUpperCase()
        };
        
        if (!data.symbol || !/^[A-Z]{1,5}$/.test(data.symbol)) {
            this.showNotification('Please enter a valid symbol (1-5 uppercase letters)', 'error');
            return;
        }
        
        // Use setTimeout to avoid blocking the UI
        setTimeout(() => {
            this.eventManager.emit('ui:showLoading');
            this.eventManager.emit('schema:generateFromEndpoints', data);
        }, 0);
    }

    async handleUrlsSubmit(event) {
        event.preventDefault();
        
        const urlsText = document.getElementById('urlsInput').value;
        const urls = urlsText.split('\n').filter(url => url.trim() !== '');
        
        if (urls.length === 0) {
            this.showNotification('Please enter at least one URL', 'error');
            return;
        }
        
        const invalidUrls = urls.filter(url => !this.isValidUrl(url.trim()));
        if (invalidUrls.length > 0) {
            this.showNotification(`Invalid URLs found: ${invalidUrls.join(', ')}`, 'error');
            return;
        }
        
        // Use setTimeout to avoid blocking the UI
        setTimeout(() => {
            this.eventManager.emit('ui:showLoading');
            this.eventManager.emit('schema:generateFromUrls', { urls });
        }, 0);
    }

    // Schema editor handlers
    handleSaveSchema() {
        if (!this.currentSchema) {
            this.showNotification('No schema loaded', 'error');
            return;
        }
        
        const editorContent = document.getElementById('schemaEditor').value;
        try {
            const parsedSchema = JSON.parse(editorContent);
            // Use setTimeout to avoid blocking the UI
            setTimeout(() => {
                this.eventManager.emit('schema:save', {
                    schema: parsedSchema,
                    filename: this.currentSchema.filename
                });
            }, 0);
        } catch (error) {
            this.showNotification('Invalid JSON: ' + error.message, 'error');
        }
    }

    handleResetSchema() {
        if (this.currentSchema) {
            // Use setTimeout to avoid blocking the UI
            setTimeout(() => {
                document.getElementById('schemaEditor').value = JSON.stringify(this.currentSchema.data, null, 2);
                this.showNotification('Schema reset to original', 'info');
            }, 0);
        }
    }

    handleFormatSchema() {
        const editorContent = document.getElementById('schemaEditor').value;
        try {
            const parsedSchema = JSON.parse(editorContent);
            // Use setTimeout to avoid blocking the UI
            setTimeout(() => {
                document.getElementById('schemaEditor').value = JSON.stringify(parsedSchema, null, 2);
                this.showNotification('JSON formatted successfully!', 'success');
            }, 0);
        } catch (error) {
            this.showNotification('Invalid JSON: ' + error.message, 'error');
        }
    }

    handleCopySchema() {
        const schemaContent = document.getElementById('schemaContent').textContent;
        // Use setTimeout to avoid blocking the UI
        setTimeout(() => {
            navigator.clipboard.writeText(schemaContent).then(() => {
                this.showNotification('Schema copied to clipboard!', 'success');
            }).catch(() => {
                this.showNotification('Failed to copy to clipboard', 'error');
            });
        }, 0);
    }

    handleValidateSchema() {
        if (!this.currentSchema) {
            this.showNotification('No schema loaded', 'error');
            return;
        }
        
        const editorContent = document.getElementById('schemaEditor').value;
        try {
            const parsedSchema = JSON.parse(editorContent);
            this.eventManager.emit('validation:start', parsedSchema);
        } catch (error) {
            this.showNotification('Invalid JSON: ' + error.message, 'error');
        }
    }

    // Button handlers
    handleRefreshSchemas() {
        // Use setTimeout to avoid blocking the UI
        setTimeout(() => {
            this.eventManager.emit('schema:refresh');
        }, 0);
    }

    handleClearSchemas() {
        if (confirm('Are you sure you want to delete ALL saved schemas? This action cannot be undone.')) {
            // Use setTimeout to avoid blocking the UI
            setTimeout(() => {
                this.eventManager.emit('schema:clearAll');
            }, 0);
        }
    }

    // UI update methods
    updateSchemaViewer(schemaData) {
        this.currentSchema = schemaData;
        
        const schemaViewer = document.getElementById('schemaViewer');
        const schemaContent = document.getElementById('schemaContent');
        const editor = document.getElementById('schemaEditor');
        
        if (schemaContent) {
            schemaContent.textContent = JSON.stringify(schemaData.data, null, 2);
        }
        
        if (editor) {
            editor.value = JSON.stringify(schemaData.data, null, 2);
        }
        
        this.showSchemaViewer();
    }

    showSchemaViewer() {
        const schemaViewer = document.getElementById('schemaViewer');
        if (schemaViewer) {
            schemaViewer.style.display = 'block';
            schemaViewer.style.opacity = '0';
            schemaViewer.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                schemaViewer.style.transition = 'all 0.3s ease';
                schemaViewer.style.opacity = '1';
                schemaViewer.style.transform = 'translateY(0)';
            }, 10);
        }
    }

    displaySearchResults(results) {
        const searchResults = document.getElementById('searchResults');
        const searchResultsList = document.getElementById('searchResultsList');
        const searchCount = document.getElementById('searchCount');
        
        if (searchCount) {
            searchCount.textContent = results.total_results;
        }
        
        if (results.results.length === 0) {
            if (searchResultsList) {
                searchResultsList.innerHTML = '<p class="text-muted text-center">No schemas found matching your criteria.</p>';
            }
            return;
        }
        
        let html = '';
        results.results.forEach(result => {
            html += this.createSchemaItemHTML(result, 'search-result');
        });
        
        if (searchResultsList) {
            searchResultsList.innerHTML = html;
        }
        
        if (searchResults) {
            searchResults.style.display = 'block';
        }
    }

    displayValidationResults(results) {
        const validationResults = document.getElementById('validationResults');
        if (!validationResults) return;
        
        let html = '<div class="validation-results">';
        
        // Validation status
        const statusClass = results.valid ? 'success' : 'danger';
        const statusIcon = results.valid ? 'check-circle' : 'exclamation-triangle';
        
        html += `
            <div class="alert alert-${statusClass}">
                <i class="fas fa-${statusIcon}"></i>
                <strong>Schema ${results.valid ? 'Valid' : 'Invalid'}</strong>
            </div>
        `;
        
        // Errors
        if (results.errors && results.errors.length > 0) {
            html += '<h6 class="text-danger"><i class="fas fa-times-circle"></i> Errors:</h6>';
            html += '<ul class="list-unstyled">';
            results.errors.forEach(error => {
                html += `<li class="text-danger"><i class="fas fa-times"></i> ${error}</li>`;
            });
            html += '</ul>';
        }
        
        // Warnings
        if (results.warnings && results.warnings.length > 0) {
            html += '<h6 class="text-warning"><i class="fas fa-exclamation-triangle"></i> Warnings:</h6>';
            html += '<ul class="list-unstyled">';
            results.warnings.forEach(warning => {
                html += `<li class="text-warning"><i class="fas fa-exclamation"></i> ${warning}</li>`;
            });
            html += '</ul>';
        }
        
        // Statistics
        if (results.stats) {
            html += this.createStatsHTML(results.stats);
        }
        
        html += '</div>';
        validationResults.innerHTML = html;
    }

    createStatsHTML(stats) {
        let html = '<h6 class="text-info"><i class="fas fa-chart-bar"></i> Schema Statistics:</h6>';
        html += '<div class="row">';
        html += `
            <div class="col-md-6">
                <table class="table table-sm">
                    <tr><td><strong>Total Fields:</strong></td><td>${stats.total_fields}</td></tr>
                    <tr><td><strong>Nested Objects:</strong></td><td>${stats.nested_objects}</td></tr>
                    <tr><td><strong>Arrays:</strong></td><td>${stats.arrays}</td></tr>
                </table>
            </div>
            <div class="col-md-6">
                <table class="table table-sm">
                    <tr><td><strong>Primitive Types:</strong></td><td>${stats.primitive_types}</td></tr>
                    <tr><td><strong>Max Depth:</strong></td><td>${stats.max_depth}</td></tr>
                </table>
            </div>
        </div>
        `;
        
        if (stats.field_types && Object.keys(stats.field_types).length > 0) {
            html += '<h6 class="text-primary">Field Types:</h6>';
            html += '<div class="d-flex flex-wrap gap-1">';
            Object.entries(stats.field_types).forEach(([type, count]) => {
                html += `<span class="badge bg-primary">${type}: ${count}</span>`;
            });
            html += '</div>';
        }
        
        return html;
    }

    createSchemaItemHTML(schema, className = '') {
        const url = schema.url || 'Unknown URL';
        const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
        const domain = schema.domain || 'Unknown';
        const resourceType = schema.resource_type || 'api';
        const tags = schema.tags ? schema.tags.slice(0, 3).join(', ') : '';
        const score = schema.search_score || 0;
        
        return `
            <div class="schema-item ${className}" onclick="window.hippoApp.eventManager.emit('schema:view', '${schema.id}')">
                <div class="d-flex justify-content-between align-items-center">
                    <div class="flex-grow-1">
                        <div class="d-flex align-items-center mb-1">
                            <i class="fas fa-tag text-info me-2"></i>
                            <span class="fw-semibold">${schema.id}</span>
                            <span class="badge bg-secondary ms-2">${domain}</span>
                            ${score > 0 ? `<span class="badge bg-success ms-1">Score: ${score}</span>` : ''}
                        </div>
                        <small class="text-muted d-block">${shortUrl}</small>
                        <div class="d-flex gap-3 mt-1">
                            <small class="text-muted"><i class="fas fa-layer-group"></i> ${resourceType}</small>
                            ${tags ? `<small class="text-muted"><i class="fas fa-tags"></i> ${tags}</small>` : ''}
                        </div>
                    </div>
                    <div class="btn-group" role="group">
                        <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); window.hippoApp.eventManager.emit('schema:download', '${schema.filename}')" title="Download">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn hippo-btn-info btn-sm" onclick="event.stopPropagation(); window.hippoApp.eventManager.emit('schema:info', '${schema.id}')" title="Info">
                            <i class="fas fa-info"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    }

    updateGraphInfo(graphData) {
        const elements = {
            nodeCount: document.getElementById('nodeCount'),
            edgeCount: document.getElementById('edgeCount'),
            maxDepth: document.getElementById('maxDepth'),
            graphType: document.getElementById('graphType'),
            complexity: document.getElementById('complexity'),
            graphSize: document.getElementById('graphSize')
        };
        
        if (elements.nodeCount) elements.nodeCount.textContent = graphData.nodes;
        if (elements.edgeCount) elements.edgeCount.textContent = graphData.edges;
        if (elements.maxDepth) elements.maxDepth.textContent = graphData.depth;
        if (elements.graphType) elements.graphType.textContent = graphData.type;
        if (elements.complexity) elements.complexity.textContent = this.getComplexityLevel(graphData.nodes, graphData.edges);
        if (elements.graphSize) elements.graphSize.textContent = this.getSizeLevel(graphData.nodes);
        
        const graphInfo = document.getElementById('graphInfo');
        if (graphInfo) {
            graphInfo.style.display = 'block';
        }
    }

    getComplexityLevel(nodes, edges) {
        const ratio = edges / nodes;
        if (ratio < 0.5) return 'Low';
        if (ratio < 1.5) return 'Medium';
        return 'High';
    }

    getSizeLevel(nodes) {
        if (nodes < 10) return 'Small';
        if (nodes < 50) return 'Medium';
        return 'Large';
    }

    // Loading and notification methods
    showLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.display = 'block';
            loading.style.opacity = '0';
            loading.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                loading.style.transition = 'all 0.3s ease';
                loading.style.opacity = '1';
                loading.style.transform = 'translateY(0)';
            }, 10);
        }
    }

    hideLoading() {
        const loading = document.getElementById('loading');
        if (loading) {
            loading.style.opacity = '0';
            loading.style.transform = 'translateY(-20px)';
            
            setTimeout(() => {
                loading.style.display = 'none';
            }, 300);
        }
    }

    showNotification(message, type = 'info') {
        // Don't emit event, call NotificationManager directly
        if (window.hippoApp && window.hippoApp.notificationManager) {
            window.hippoApp.notificationManager.show(message, type);
        } else {
            console.log(`Notification: ${message} (${type})`);
        }
    }
    
    handleShowNotification(data) {
        // This should not be called - it creates infinite loop
        console.warn('handleShowNotification called - this should not happen');
    }
    
    handleSchemaListUpdate(data) {
        this.updateSchemaList(data);
    }
    
    updateSchemaList(data) {
        const schemasList = document.getElementById('schemasList');
        if (!schemasList) return;
        
        let html = '';
        
        // Show saved schemas first
        if (data.saved && data.saved.length > 0) {
            html += '<h6 class="text-primary mb-3"><i class="fas fa-save"></i> Saved Schemas:</h6>';
            
            data.saved.forEach(schema => {
                const date = new Date(schema.timestamp).toLocaleString();
                const size = this.formatFileSize(schema.size || 0);
                const url = schema.data.url || 'Unknown URL';
                const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
                
                html += `
                    <div class="schema-item saved-schema" onclick="window.hippoApp.eventManager.emit('schema:view', '${schema.filename}')">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="flex-grow-1">
                                <div class="d-flex align-items-center mb-1">
                                    <i class="fas fa-file-code text-success me-2"></i>
                                    <span class="fw-semibold">${schema.filename}</span>
                                </div>
                                <small class="text-muted d-block">${shortUrl}</small>
                                <div class="d-flex gap-3 mt-1">
                                    <small class="text-muted"><i class="fas fa-calendar"></i> ${date}</small>
                                    <small class="text-muted"><i class="fas fa-weight"></i> ${size}</small>
                                </div>
                            </div>
                            <div class="btn-group" role="group">
                                <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); window.hippoApp.eventManager.emit('schema:download', '${schema.filename}')" title="Download">
                                    <i class="fas fa-download"></i>
                                </button>
                                <button class="btn hippo-btn-danger btn-sm" onclick="event.stopPropagation(); window.hippoApp.eventManager.emit('schema:delete', '${schema.filename}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        // Show indexed schemas
        if (data.indexed && data.indexed.length > 0) {
            if (html) html += '<hr class="my-3">';
            html += '<h6 class="text-info mb-3"><i class="fas fa-database"></i> Indexed Schemas:</h6>';
            
            data.indexed.forEach(schemaInfo => {
                html += this.createSchemaItemHTML(schemaInfo, 'indexed-schema');
            });
        }
        
        if (!html) {
            html = '<p class="text-muted"><i class="fas fa-info-circle"></i> No schemas generated yet.</p>';
        }
        
        schemasList.innerHTML = html;
    }
    
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
}
