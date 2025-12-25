/**
 * Schema Manager - Handles all schema-related operations
 * Manages schema generation, storage, retrieval, and indexing
 */

import { EventManager } from './events.js';

export class SchemaManager {
    constructor() {
        this.eventManager = null;
        this.schemas = new Map();
        this.indexedSchemas = new Map();
        this.currentSchema = null;
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        await this.loadSchemas();
        
        this.isInitialized = true;
        console.log('SchemaManager initialized');
    }

    setupEventListeners() {
        // Schema generation events
        this.eventManager.on('schema:generateFromEndpoints', this.handleGenerateFromEndpoints.bind(this));
        this.eventManager.on('schema:generateFromUrls', this.handleGenerateFromUrls.bind(this));
        
        // Schema management events
        this.eventManager.on('schema:save', this.handleSaveSchema.bind(this));
        this.eventManager.on('schema:refresh', this.handleRefreshSchemas.bind(this));
        this.eventManager.on('schema:clearAll', this.handleClearAllSchemas.bind(this));
        this.eventManager.on('schema:view', this.handleViewSchema.bind(this));
        this.eventManager.on('schema:download', this.handleDownloadSchema.bind(this));
        this.eventManager.on('schema:info', this.handleShowSchemaInfo.bind(this));
    }

    // Schema generation methods
    async handleGenerateFromEndpoints(data) {
        try {
            const response = await fetch('/api/generate_from_endpoints', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            
            if (result.success) {
                this.eventManager.emit('notification:show', {
                    message: result.message,
                    type: 'success'
                });
                
                // Save schemas to localStorage first
                await this.saveSchemasToLocalStorage(result.schema_files);
                
                // Then refresh the schema list
                await this.loadSchemas();
            } else {
                this.eventManager.emit('notification:show', {
                    message: result.error,
                    type: 'error'
                });
            }
        } catch (error) {
            this.eventManager.emit('notification:show', {
                message: 'Network error: ' + error.message,
                type: 'error'
            });
        } finally {
            this.eventManager.emit('ui:hideLoading');
        }
    }

    async handleGenerateFromUrls(data) {
        try {
            const response = await fetch('/api/generate_from_urls', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });

            const result = await response.json();
            
            if (result.success) {
                this.eventManager.emit('notification:show', {
                    message: result.message,
                    type: 'success'
                });
                
                // Save schemas to localStorage first
                await this.saveSchemasToLocalStorage(result.schema_files);
                
                // Then refresh the schema list
                await this.loadSchemas();
            } else {
                this.eventManager.emit('notification:show', {
                    message: result.error,
                    type: 'error'
                });
            }
        } catch (error) {
            this.eventManager.emit('notification:show', {
                message: 'Network error: ' + error.message,
                type: 'error'
            });
        } finally {
            this.eventManager.emit('ui:hideLoading');
        }
    }

    // Schema management methods
    async handleSaveSchema(data) {
        try {
            const response = await fetch(`/api/schema/${data.filename}/edit`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data.schema)
            });

            const result = await response.json();
            
            if (result.success) {
                this.currentSchema = data.schema;
                this.eventManager.emit('schema:saved', data);
            } else {
                this.eventManager.emit('notification:show', {
                    message: 'Error saving schema: ' + result.error,
                    type: 'error'
                });
            }
        } catch (error) {
            this.eventManager.emit('notification:show', {
                message: 'Error saving schema: ' + error.message,
                type: 'error'
            });
        }
    }

    async handleRefreshSchemas() {
        await this.loadSchemas();
    }

    async handleClearAllSchemas() {
        localStorage.removeItem('schema_generator_schemas');
        await this.loadSchemas();
        this.eventManager.emit('notification:show', {
            message: 'All schemas cleared',
            type: 'info'
        });
    }

    async handleViewSchema(schemaId) {
        try {
            const response = await fetch(`/api/schema/by-id/${schemaId}`);
            const data = await response.json();
            
            this.currentSchema = {
                data: data.schema_data,
                filename: data.index_info.filename,
                id: schemaId
            };
            
            this.eventManager.emit('schema:loaded', this.currentSchema);
        } catch (error) {
            this.eventManager.emit('notification:show', {
                message: 'Error loading schema: ' + error.message,
                type: 'error'
            });
        }
    }

    handleDownloadSchema(filename) {
        window.open(`/api/download/${filename}`, '_blank');
        this.eventManager.emit('notification:show', {
            message: `Downloaded ${filename}`,
            type: 'success'
        });
    }

    async handleShowSchemaInfo(schemaId) {
        try {
            const response = await fetch(`/api/schema/by-id/${schemaId}`);
            const data = await response.json();
            
            this.showSchemaInfoModal(data.index_info);
        } catch (error) {
            this.eventManager.emit('notification:show', {
                message: 'Error loading schema information',
                type: 'error'
            });
        }
    }

    // Core schema operations
    async loadSchemas() {
        try {
            const [savedSchemas, indexedResponse] = await Promise.all([
                this.getSavedSchemas(),
                fetch('/api/schemas/index')
            ]);
            
            const indexedData = await indexedResponse.json();
            
            // Update internal maps
            this.schemas.clear();
            this.indexedSchemas.clear();
            
            Object.values(savedSchemas).forEach(schema => {
                this.schemas.set(schema.filename, schema);
            });
            
            if (indexedData.schemas) {
                indexedData.schemas.forEach(schema => {
                    this.indexedSchemas.set(schema.id, schema);
                });
            }
            
            this.eventManager.emit('schema:listUpdated', {
                saved: Array.from(this.schemas.values()),
                indexed: Array.from(this.indexedSchemas.values())
            });
            
        } catch (error) {
            console.error('Error loading schemas:', error);
            this.eventManager.emit('notification:show', {
                message: 'Error loading schemas',
                type: 'error'
            });
        }
    }

    async refreshSchemas() {
        await this.loadSchemas();
    }

    async saveSchemasToLocalStorage(filenames) {
        let savedCount = 0;
        
        for (const filename of filenames) {
            try {
                const response = await fetch(`/api/schema/${filename}`);
                const schemaData = await response.json();
                
                this.saveSchemaToLocalStorage(filename, schemaData);
                savedCount++;
                
            } catch (error) {
                console.error(`Error saving schema ${filename}:`, error);
                this.eventManager.emit('notification:show', {
                    message: `Error saving ${filename}`,
                    type: 'error'
                });
            }
        }
        
        if (savedCount === filenames.length) {
            this.eventManager.emit('notification:show', {
                message: `All ${savedCount} schemas saved successfully!`,
                type: 'success'
            });
        }
    }

    saveSchemaToLocalStorage(filename, schemaData) {
        try {
            const savedSchemas = this.getSavedSchemas();
            
            // Check if schema already exists to avoid duplicates
            if (savedSchemas[filename]) {
                console.log(`Schema ${filename} already exists, skipping save`);
                return;
            }
            
            savedSchemas[filename] = {
                data: schemaData,
                timestamp: new Date().toISOString(),
                filename: filename,
                size: JSON.stringify(schemaData).length
            };
            
            localStorage.setItem('schema_generator_schemas', JSON.stringify(savedSchemas));
            console.log(`Saved schema ${filename} to localStorage`);
            
        } catch (error) {
            console.error('Error saving to localStorage:', error);
            this.eventManager.emit('notification:show', {
                message: 'Error saving schema to local storage',
                type: 'error'
            });
        }
    }

    getSavedSchemas() {
        try {
            const saved = localStorage.getItem('schema_generator_schemas');
            return saved ? JSON.parse(saved) : {};
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return {};
        }
    }

    // Schema info modal
    showSchemaInfoModal(indexInfo) {
        const modalContent = `
            <div class="modal fade" id="schemaInfoModal" tabindex="-1">
                <div class="modal-dialog modal-lg">
                    <div class="modal-content">
                        <div class="modal-header">
                            <h5 class="modal-title">
                                <i class="fas fa-info-circle text-info me-2"></i>
                                Schema Information
                            </h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="row">
                                <div class="col-md-6">
                                    <h6 class="text-primary">Basic Information</h6>
                                    <table class="table table-sm">
                                        <tr><td><strong>Schema ID:</strong></td><td>${indexInfo.id}</td></tr>
                                        <tr><td><strong>Domain:</strong></td><td>${indexInfo.domain}</td></tr>
                                        <tr><td><strong>Resource Type:</strong></td><td>${indexInfo.resource_type}</td></tr>
                                        <tr><td><strong>Version:</strong></td><td>${indexInfo.version || 'N/A'}</td></tr>
                                        <tr><td><strong>Symbol:</strong></td><td>${indexInfo.symbol || 'N/A'}</td></tr>
                                        <tr><td><strong>Endpoint:</strong></td><td>${indexInfo.endpoint_name || 'N/A'}</td></tr>
                                    </table>
                                </div>
                                <div class="col-md-6">
                                    <h6 class="text-primary">Technical Details</h6>
                                    <table class="table table-sm">
                                        <tr><td><strong>Schema Size:</strong></td><td>${this.formatFileSize(indexInfo.schema_size)}</td></tr>
                                        <tr><td><strong>Created:</strong></td><td>${new Date(indexInfo.created_at).toLocaleString()}</td></tr>
                                        <tr><td><strong>Filename:</strong></td><td>${indexInfo.filename}</td></tr>
                                        <tr><td><strong>Path Parts:</strong></td><td>${indexInfo.path_parts.join(' → ')}</td></tr>
                                    </table>
                                </div>
                            </div>
                            
                            <div class="mt-3">
                                <h6 class="text-primary">Tags</h6>
                                <div class="d-flex flex-wrap gap-1">
                                    ${indexInfo.tags.map(tag => `<span class="badge bg-secondary">${tag}</span>`).join('')}
                                </div>
                            </div>
                            
                            <div class="mt-3">
                                <h6 class="text-primary">Full URL</h6>
                                <code class="d-block p-2 bg-light rounded">${indexInfo.url}</code>
                            </div>
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn hippo-btn-outline" onclick="window.hippoApp.eventManager.emit('schema:download', '${indexInfo.filename}')">
                                <i class="fas fa-download me-1"></i> Download Schema
                            </button>
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Close</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal if any
        const existingModal = document.getElementById('schemaInfoModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add modal to page
        document.body.insertAdjacentHTML('beforeend', modalContent);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('schemaInfoModal'));
        modal.show();
    }

    // Utility methods
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    getCurrentSchema() {
        return this.currentSchema;
    }

    getAllSchemas() {
        return {
            saved: Array.from(this.schemas.values()),
            indexed: Array.from(this.indexedSchemas.values())
        };
    }

    getSchemaById(id) {
        return this.indexedSchemas.get(id);
    }

    getSchemaByFilename(filename) {
        return this.schemas.get(filename);
    }
}
