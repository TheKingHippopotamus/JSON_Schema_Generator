/**
 * Search Manager - Handles all search and filtering operations
 * Manages schema search, filtering, and result display
 */

import { EventManager } from './events.js';

export class SearchManager {
    constructor() {
        this.eventManager = null;
        this.currentQuery = '';
        this.currentFilters = {};
        this.searchResults = [];
        this.isSearching = false;
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        this.setupSearchUI();
        
        this.isInitialized = true;
        console.log('SearchManager initialized');
    }

    setupEventListeners() {
        this.eventManager.on('search:submit', this.handleSearchSubmit.bind(this));
        this.eventManager.on('search:clear', this.handleClearSearch.bind(this));
        this.eventManager.on('search:filter', this.handleFilterChange.bind(this));
    }

    setupSearchUI() {
        const searchInput = document.getElementById('searchInput');
        const searchBtn = document.querySelector('[onclick="performSearch()"]');
        const clearBtn = document.querySelector('[onclick="clearFilters()"]');
        
        if (searchInput) {
            searchInput.addEventListener('input', this.handleSearchInput.bind(this));
        }
        
        if (searchBtn) {
            searchBtn.addEventListener('click', this.handleSearchSubmit.bind(this));
        }
        
        if (clearBtn) {
            clearBtn.addEventListener('click', this.handleClearSearch.bind(this));
        }
        
        // Setup filter inputs
        this.setupFilterInputs();
    }

    setupFilterInputs() {
        const filterInputs = [
            'filterDomain',
            'filterVersion', 
            'filterSymbol',
            'filterMinSize',
            'filterMaxSize'
        ];
        
        filterInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.addEventListener('input', this.handleFilterInput.bind(this));
            }
        });
    }

    handleSearchInput(event) {
        this.currentQuery = event.target.value.trim();
        
        // Auto-search after 300ms delay
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            if (this.currentQuery.length > 2) {
                this.performSearch();
            }
        }, 300);
    }

    handleFilterInput(event) {
        const inputId = event.target.id;
        const value = event.target.value.trim();
        
        // Update current filters
        switch (inputId) {
            case 'filterDomain':
                this.currentFilters.domain = value || undefined;
                break;
            case 'filterVersion':
                this.currentFilters.version = value || undefined;
                break;
            case 'filterSymbol':
                this.currentFilters.symbol = value || undefined;
                break;
            case 'filterMinSize':
                this.currentFilters.min_size = value ? parseInt(value) : undefined;
                break;
            case 'filterMaxSize':
                this.currentFilters.max_size = value ? parseInt(value) : undefined;
                break;
        }
        
        // Remove undefined values
        Object.keys(this.currentFilters).forEach(key => {
            if (this.currentFilters[key] === undefined) {
                delete this.currentFilters[key];
            }
        });
    }

    handleSearchSubmit() {
        this.performSearch();
    }

    handleClearSearch() {
        // Clear search input
        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.value = '';
        }
        
        // Clear filter inputs
        const filterInputs = [
            'filterDomain',
            'filterVersion',
            'filterSymbol', 
            'filterMinSize',
            'filterMaxSize'
        ];
        
        filterInputs.forEach(inputId => {
            const input = document.getElementById(inputId);
            if (input) {
                input.value = '';
            }
        });
        
        // Reset state
        this.currentQuery = '';
        this.currentFilters = {};
        this.searchResults = [];
        
        // Hide search results
        const searchResults = document.getElementById('searchResults');
        if (searchResults) {
            searchResults.style.display = 'none';
        }
        
        // Reload schemas
        this.eventManager.emit('schema:refresh');
        
        this.eventManager.emit('notification:show', {
            message: 'Search cleared',
            type: 'info'
        });
    }

    handleFilterChange(filterData) {
        this.currentFilters = { ...this.currentFilters, ...filterData };
        this.performSearch();
    }

    async performSearch() {
        if (this.isSearching) return;
        
        // Check if we have search criteria
        if (!this.currentQuery && Object.keys(this.currentFilters).length === 0) {
            this.eventManager.emit('notification:show', {
                message: 'Please enter a search query or set filters',
                type: 'info'
            });
            return;
        }
        
        this.isSearching = true;
        
        try {
            // Show loading state
            this.showSearchLoading();
            
            // Perform search
            const results = await this.searchSchemas(this.currentQuery, this.currentFilters);
            
            // Update results
            this.searchResults = results.results || [];
            
            // Emit search completed event
            this.eventManager.emit('search:completed', {
                results: this.searchResults,
                totalResults: results.total_results || 0,
                query: this.currentQuery,
                filters: this.currentFilters
            });
            
        } catch (error) {
            console.error('Search error:', error);
            this.eventManager.emit('notification:show', {
                message: 'Search failed. Please try again.',
                type: 'error'
            });
        } finally {
            this.isSearching = false;
            this.hideSearchLoading();
        }
    }

    async searchSchemas(query, filters = {}) {
        const params = new URLSearchParams();
        
        if (query) params.append('q', query);
        if (filters.domain) params.append('domain', filters.domain);
        if (filters.version) params.append('version', filters.version);
        if (filters.symbol) params.append('symbol', filters.symbol);
        if (filters.min_size) params.append('min_size', filters.min_size);
        if (filters.max_size) params.append('max_size', filters.max_size);
        
        const response = await fetch(`/api/schemas/search?${params.toString()}`);
        
        if (!response.ok) {
            throw new Error(`Search request failed: ${response.status}`);
        }
        
        return await response.json();
    }

    showSearchLoading() {
        const searchResults = document.getElementById('searchResults');
        const searchResultsList = document.getElementById('searchResultsList');
        
        if (searchResults) {
            searchResults.style.display = 'block';
        }
        
        if (searchResultsList) {
            searchResultsList.innerHTML = `
                <div class="text-center">
                    <div class="spinner-border spinner-border-sm text-primary"></div>
                    <p class="mt-2">Searching...</p>
                </div>
            `;
        }
    }

    hideSearchLoading() {
        // Loading state is handled by the results display
    }

    // Search result processing
    processSearchResults(results) {
        return results.map(result => ({
            ...result,
            shortUrl: this.truncateUrl(result.url),
            displayTags: this.formatTags(result.tags),
            score: result.search_score || 0
        }));
    }

    truncateUrl(url, maxLength = 40) {
        if (!url) return 'Unknown URL';
        return url.length > maxLength ? url.substring(0, maxLength) + '...' : url;
    }

    formatTags(tags, maxTags = 3) {
        if (!tags || !Array.isArray(tags)) return '';
        return tags.slice(0, maxTags).join(', ');
    }

    // Advanced search methods
    searchByDomain(domain) {
        this.currentFilters.domain = domain;
        this.performSearch();
    }

    searchByVersion(version) {
        this.currentFilters.version = version;
        this.performSearch();
    }

    searchBySymbol(symbol) {
        this.currentFilters.symbol = symbol;
        this.performSearch();
    }

    searchBySizeRange(minSize, maxSize) {
        this.currentFilters.min_size = minSize;
        this.currentFilters.max_size = maxSize;
        this.performSearch();
    }

    // Search history (optional feature)
    saveSearchToHistory(query, filters) {
        const searchHistory = this.getSearchHistory();
        const searchEntry = {
            query,
            filters,
            timestamp: new Date().toISOString(),
            resultCount: this.searchResults.length
        };
        
        searchHistory.unshift(searchEntry);
        
        // Keep only last 10 searches
        if (searchHistory.length > 10) {
            searchHistory.splice(10);
        }
        
        localStorage.setItem('schema_search_history', JSON.stringify(searchHistory));
    }

    getSearchHistory() {
        try {
            const history = localStorage.getItem('schema_search_history');
            return history ? JSON.parse(history) : [];
        } catch (error) {
            console.error('Error reading search history:', error);
            return [];
        }
    }

    clearSearchHistory() {
        localStorage.removeItem('schema_search_history');
    }

    // Search suggestions (optional feature)
    getSearchSuggestions(query) {
        if (query.length < 2) return [];
        
        const suggestions = [];
        const allSchemas = window.hippoApp.schemaManager.getAllSchemas();
        
        // Extract unique domains
        const domains = new Set();
        allSchemas.indexed.forEach(schema => {
            if (schema.domain && schema.domain.toLowerCase().includes(query.toLowerCase())) {
                domains.add(schema.domain);
            }
        });
        
        // Extract unique resource types
        const resourceTypes = new Set();
        allSchemas.indexed.forEach(schema => {
            if (schema.resource_type && schema.resource_type.toLowerCase().includes(query.toLowerCase())) {
                resourceTypes.add(schema.resource_type);
            }
        });
        
        // Extract unique symbols
        const symbols = new Set();
        allSchemas.indexed.forEach(schema => {
            if (schema.symbol && schema.symbol.toLowerCase().includes(query.toLowerCase())) {
                symbols.add(schema.symbol);
            }
        });
        
        // Combine suggestions
        suggestions.push(...Array.from(domains).slice(0, 3));
        suggestions.push(...Array.from(resourceTypes).slice(0, 3));
        suggestions.push(...Array.from(symbols).slice(0, 3));
        
        return suggestions.slice(0, 5);
    }

    // Export search results
    exportSearchResults(format = 'json') {
        if (this.searchResults.length === 0) {
            this.eventManager.emit('notification:show', {
                message: 'No search results to export',
                type: 'info'
            });
            return;
        }
        
        let data, filename, mimeType;
        
        switch (format) {
            case 'json':
                data = JSON.stringify(this.searchResults, null, 2);
                filename = `search_results_${new Date().toISOString().split('T')[0]}.json`;
                mimeType = 'application/json';
                break;
            case 'csv':
                data = this.convertToCSV(this.searchResults);
                filename = `search_results_${new Date().toISOString().split('T')[0]}.csv`;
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
            message: `Search results exported as ${filename}`,
            type: 'success'
        });
    }

    convertToCSV(results) {
        if (results.length === 0) return '';
        
        const headers = ['ID', 'Domain', 'Resource Type', 'Version', 'Symbol', 'URL', 'Tags', 'Size'];
        const rows = results.map(result => [
            result.id || '',
            result.domain || '',
            result.resource_type || '',
            result.version || '',
            result.symbol || '',
            result.url || '',
            (result.tags || []).join(';'),
            result.schema_size || ''
        ]);
        
        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');
        
        return csvContent;
    }

    // Getter methods
    getCurrentQuery() {
        return this.currentQuery;
    }

    getCurrentFilters() {
        return { ...this.currentFilters };
    }

    getSearchResults() {
        return [...this.searchResults];
    }

    getSearchStats() {
        return {
            query: this.currentQuery,
            filtersCount: Object.keys(this.currentFilters).length,
            resultsCount: this.searchResults.length,
            isSearching: this.isSearching
        };
    }
}
