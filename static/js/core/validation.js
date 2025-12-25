/**
 * Validation Manager - Handles schema validation and analysis
 * Manages schema validation, statistics, and quality checks
 */

import { EventManager } from './events.js';

export class ValidationManager {
    constructor() {
        this.eventManager = null;
        this.currentSchema = null;
        this.validationRules = new Map();
        this.validationHistory = [];
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        this.setupValidationRules();
        
        this.isInitialized = true;
        console.log('ValidationManager initialized');
    }

    setupEventListeners() {
        this.eventManager.on('validation:start', this.handleValidationStart.bind(this));
        this.eventManager.on('validation:rule', this.handleValidationRule.bind(this));
        this.eventManager.on('validation:clear', this.handleClearValidation.bind(this));
    }

    setupValidationRules() {
        // Basic validation rules
        this.addValidationRule('required_fields', this.validateRequiredFields.bind(this));
        this.addValidationRule('type_consistency', this.validateTypeConsistency.bind(this));
        this.addValidationRule('naming_convention', this.validateNamingConvention.bind(this));
        this.addValidationRule('depth_limit', this.validateDepthLimit.bind(this));
        this.addValidationRule('size_limit', this.validateSizeLimit.bind(this));
    }

    addValidationRule(name, ruleFunction) {
        this.validationRules.set(name, ruleFunction);
    }

    removeValidationRule(name) {
        this.validationRules.delete(name);
    }

    setCurrentSchema(schemaData) {
        this.currentSchema = schemaData;
    }

    handleValidationStart(schemaData) {
        this.validateSchema(schemaData);
    }

    handleValidationRule(ruleData) {
        const { name, enabled } = ruleData;
        if (this.validationRules.has(name)) {
            // Rule management logic here
            console.log(`Validation rule ${name} ${enabled ? 'enabled' : 'disabled'}`);
        }
    }

    handleClearValidation() {
        this.validationHistory = [];
        this.eventManager.emit('validation:cleared');
    }

    async validateSchema(schemaData) {
        if (!schemaData) {
            this.eventManager.emit('notification:show', {
                message: 'No schema data to validate',
                type: 'error'
            });
            return;
        }

        try {
            // Show validation progress
            const progressId = this.eventManager.emit('notification:show', {
                message: 'Validating schema...',
                type: 'info',
                persistent: true
            });

            const validationResults = {
                valid: true,
                errors: [],
                warnings: [],
                stats: null,
                rules: {},
                timestamp: new Date().toISOString()
            };

            // Run all validation rules
            for (const [ruleName, ruleFunction] of this.validationRules) {
                try {
                    const ruleResult = await ruleFunction(schemaData);
                    validationResults.rules[ruleName] = ruleResult;
                    
                    if (ruleResult.errors) {
                        validationResults.errors.push(...ruleResult.errors);
                    }
                    
                    if (ruleResult.warnings) {
                        validationResults.warnings.push(...ruleResult.warnings);
                    }
                    
                    if (ruleResult.errors && ruleResult.errors.length > 0) {
                        validationResults.valid = false;
                    }
                } catch (error) {
                    console.error(`Error in validation rule ${ruleName}:`, error);
                    validationResults.warnings.push(`Validation rule ${ruleName} failed: ${error.message}`);
                }
            }

            // Generate statistics
            validationResults.stats = this.generateSchemaStats(schemaData);

            // Store validation history
            this.validationHistory.unshift(validationResults);
            if (this.validationHistory.length > 50) {
                this.validationHistory.splice(50);
            }

            // Emit validation completed event
            this.eventManager.emit('validation:completed', validationResults);

            // Hide progress notification
            this.eventManager.emit('notification:hide', { id: progressId });

        } catch (error) {
            console.error('Validation error:', error);
            this.eventManager.emit('notification:show', {
                message: 'Validation failed: ' + error.message,
                type: 'error'
            });
        }
    }

    // Validation rules implementation
    async validateRequiredFields(schemaData) {
        const errors = [];
        const warnings = [];
        
        // Check for required fields in schema
        if (typeof schemaData === 'object' && schemaData !== null) {
            if (!schemaData.hasOwnProperty('type')) {
                warnings.push('Schema should have a "type" field');
            }
            
            if (!schemaData.hasOwnProperty('properties') && schemaData.type === 'object') {
                warnings.push('Object schema should have "properties" field');
            }
        }
        
        return { errors, warnings };
    }

    async validateTypeConsistency(schemaData) {
        const errors = [];
        const warnings = [];
        
        const validateType = (obj, path = '') => {
            if (typeof obj === 'object' && obj !== null) {
                if (obj.hasOwnProperty('type')) {
                    const validTypes = ['string', 'number', 'integer', 'boolean', 'array', 'object', 'null'];
                    if (!validTypes.includes(obj.type)) {
                        errors.push(`Invalid type "${obj.type}" at ${path}`);
                    }
                }
                
                // Recursively validate nested objects
                if (obj.hasOwnProperty('properties')) {
                    Object.entries(obj.properties).forEach(([key, value]) => {
                        validateType(value, path ? `${path}.${key}` : key);
                    });
                }
                
                if (obj.hasOwnProperty('items')) {
                    validateType(obj.items, path ? `${path}[]` : '[]');
                }
            }
        };
        
        validateType(schemaData);
        
        return { errors, warnings };
    }

    async validateNamingConvention(schemaData) {
        const errors = [];
        const warnings = [];
        
        const validateNaming = (obj, path = '') => {
            if (typeof obj === 'object' && obj !== null) {
                if (obj.hasOwnProperty('properties')) {
                    Object.keys(obj.properties).forEach(key => {
                        // Check for camelCase naming
                        if (!/^[a-z][a-zA-Z0-9]*$/.test(key)) {
                            warnings.push(`Property "${key}" at ${path} should follow camelCase naming convention`);
                        }
                        
                        // Check for reserved words
                        const reservedWords = ['type', 'id', 'class', 'function', 'var', 'let', 'const'];
                        if (reservedWords.includes(key.toLowerCase())) {
                            warnings.push(`Property "${key}" at ${path} uses a reserved word`);
                        }
                        
                        // Recursively check nested properties
                        validateNaming(obj.properties[key], path ? `${path}.${key}` : key);
                    });
                }
            }
        };
        
        validateNaming(schemaData);
        
        return { errors, warnings };
    }

    async validateDepthLimit(schemaData, maxDepth = 10) {
        const errors = [];
        const warnings = [];
        
        const getDepth = (obj, currentDepth = 0) => {
            if (typeof obj === 'object' && obj !== null) {
                if (obj.hasOwnProperty('properties')) {
                    let maxChildDepth = currentDepth;
                    Object.values(obj.properties).forEach(value => {
                        const childDepth = getDepth(value, currentDepth + 1);
                        maxChildDepth = Math.max(maxChildDepth, childDepth);
                    });
                    return maxChildDepth;
                }
                
                if (obj.hasOwnProperty('items')) {
                    return getDepth(obj.items, currentDepth + 1);
                }
            }
            return currentDepth;
        };
        
        const depth = getDepth(schemaData);
        
        if (depth > maxDepth) {
            errors.push(`Schema depth (${depth}) exceeds maximum allowed depth (${maxDepth})`);
        } else if (depth > maxDepth * 0.8) {
            warnings.push(`Schema depth (${depth}) is approaching the limit (${maxDepth})`);
        }
        
        return { errors, warnings };
    }

    async validateSizeLimit(schemaData, maxSize = 1000000) {
        const errors = [];
        const warnings = [];
        
        const schemaString = JSON.stringify(schemaData);
        const size = new Blob([schemaString]).size;
        
        if (size > maxSize) {
            errors.push(`Schema size (${this.formatFileSize(size)}) exceeds maximum allowed size (${this.formatFileSize(maxSize)})`);
        } else if (size > maxSize * 0.8) {
            warnings.push(`Schema size (${this.formatFileSize(size)}) is approaching the limit (${this.formatFileSize(maxSize)})`);
        }
        
        return { errors, warnings };
    }

    // Statistics generation
    generateSchemaStats(schemaData) {
        const stats = {
            total_fields: 0,
            nested_objects: 0,
            arrays: 0,
            primitive_types: 0,
            max_depth: 0,
            field_types: {},
            complexity_score: 0
        };
        
        const analyze = (obj, depth = 0) => {
            stats.max_depth = Math.max(stats.max_depth, depth);
            
            if (typeof obj === 'string') {
                stats.total_fields++;
                stats.primitive_types++;
                stats.field_types[obj] = (stats.field_types[obj] || 0) + 1;
            } else if (typeof obj === 'object' && obj !== null) {
                if (obj.type === 'array') {
                    stats.arrays++;
                    stats.total_fields++;
                    stats.field_types['array'] = (stats.field_types['array'] || 0) + 1;
                    
                    if (obj.items) {
                        analyze(obj.items, depth + 1);
                    }
                } else if (obj.type === 'object') {
                    stats.nested_objects++;
                    
                    if (obj.properties) {
                        Object.entries(obj.properties).forEach(([key, value]) => {
                            analyze(value, depth + 1);
                        });
                    }
                } else {
                    stats.total_fields++;
                    stats.primitive_types++;
                    stats.field_types[obj.type || 'unknown'] = (stats.field_types[obj.type || 'unknown'] || 0) + 1;
                }
            }
        };
        
        analyze(schemaData);
        
        // Calculate complexity score
        stats.complexity_score = this.calculateComplexityScore(stats);
        
        return stats;
    }

    calculateComplexityScore(stats) {
        let score = 0;
        
        // Base score from field count
        score += stats.total_fields * 1;
        
        // Bonus for nested objects
        score += stats.nested_objects * 5;
        
        // Bonus for arrays
        score += stats.arrays * 3;
        
        // Depth penalty
        score += stats.max_depth * 2;
        
        // Type diversity bonus
        const typeCount = Object.keys(stats.field_types).length;
        score += typeCount * 2;
        
        return Math.round(score);
    }

    // Validation history and reporting
    getValidationHistory() {
        return [...this.validationHistory];
    }

    getLastValidation() {
        return this.validationHistory[0] || null;
    }

    exportValidationReport(format = 'json') {
        if (this.validationHistory.length === 0) {
            this.eventManager.emit('notification:show', {
                message: 'No validation history to export',
                type: 'info'
            });
            return;
        }
        
        let data, filename, mimeType;
        
        switch (format) {
            case 'json':
                data = JSON.stringify(this.validationHistory, null, 2);
                filename = `validation_report_${new Date().toISOString().split('T')[0]}.json`;
                mimeType = 'application/json';
                break;
            case 'csv':
                data = this.convertValidationToCSV(this.validationHistory);
                filename = `validation_report_${new Date().toISOString().split('T')[0]}.csv`;
                mimeType = 'text/csv';
                break;
            default:
                this.eventManager.emit('notification:show', {
                    message: 'Unsupported export format',
                    type: 'error'
                });
                return;
        }
        
        const blob = new Blob([data], { type: mimeType });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.eventManager.emit('notification:show', {
            message: `Validation report exported as ${filename}`,
            type: 'success'
        });
    }

    convertValidationToCSV(history) {
        const headers = ['Timestamp', 'Valid', 'Errors Count', 'Warnings Count', 'Total Fields', 'Nested Objects', 'Arrays', 'Max Depth', 'Complexity Score'];
        const rows = history.map(validation => [
            validation.timestamp,
            validation.valid,
            validation.errors.length,
            validation.warnings.length,
            validation.stats?.total_fields || 0,
            validation.stats?.nested_objects || 0,
            validation.stats?.arrays || 0,
            validation.stats?.max_depth || 0,
            validation.stats?.complexity_score || 0
        ]);
        
        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
        
        return csvContent;
    }

    // Utility methods
    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Custom validation methods
    validateCustomRule(ruleName, ruleFunction) {
        this.addValidationRule(ruleName, ruleFunction);
    }

    removeCustomRule(ruleName) {
        this.removeValidationRule(ruleName);
    }

    getValidationRules() {
        return Array.from(this.validationRules.keys());
    }

    // Schema quality assessment
    assessSchemaQuality(schemaData) {
        const stats = this.generateSchemaStats(schemaData);
        const validation = this.validateSchema(schemaData);
        
        let qualityScore = 100;
        
        // Deduct points for errors
        if (validation.errors) {
            qualityScore -= validation.errors.length * 10;
        }
        
        // Deduct points for warnings
        if (validation.warnings) {
            qualityScore -= validation.warnings.length * 5;
        }
        
        // Bonus for good structure
        if (stats.nested_objects > 0) {
            qualityScore += Math.min(stats.nested_objects * 2, 20);
        }
        
        // Bonus for type diversity
        const typeCount = Object.keys(stats.field_types).length;
        qualityScore += Math.min(typeCount * 3, 15);
        
        // Penalty for excessive depth
        if (stats.max_depth > 5) {
            qualityScore -= (stats.max_depth - 5) * 5;
        }
        
        return Math.max(0, Math.min(100, qualityScore));
    }
}
