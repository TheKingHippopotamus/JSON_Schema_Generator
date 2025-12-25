// Hippo Schema Generator - Enhanced JavaScript
// Modern UX with animations and improved interactions

document.addEventListener('DOMContentLoaded', function() {
    // Initialize the app with smooth animations
    initializeApp();
    
    // Form submissions with enhanced UX
    document.getElementById('endpointsForm').addEventListener('submit', handleEndpointsSubmit);
    document.getElementById('urlsForm').addEventListener('submit', handleUrlsSubmit);
    
    // Enhanced button interactions
    document.getElementById('refreshSchemas').addEventListener('click', function() {
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Refreshing...';
        loadSchemas().then(() => {
            this.innerHTML = '<i class="fas fa-refresh"></i> Refresh';
        });
    });
    
    document.getElementById('clearAllSchemas').addEventListener('click', clearAllSchemas);
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Add form validation
    setupFormValidation();
    
    // Add tooltips and help text
    setupTooltips();
    
    // Add search functionality
    setupSearchFunctionality();
    
    // Add schema editor functionality
    setupSchemaEditor();
});

function initializeApp() {
    // Load schemas with animation
    loadSchemas();
    loadSavedSchemas();
    
    // Add loading animation to cards
    const cards = document.querySelectorAll('.hippo-card');
    cards.forEach((card, index) => {
        card.style.animationDelay = `${index * 0.1}s`;
    });
}

function setupFormValidation() {
    const symbolInput = document.getElementById('symbol');
    const urlsInput = document.getElementById('urlsInput');
    
    // Symbol validation
    symbolInput.addEventListener('input', function() {
        const value = this.value.trim().toUpperCase();
        if (value && !/^[A-Z]{1,5}$/.test(value)) {
            this.classList.add('is-invalid');
            showFieldError(this, 'Symbol must be 1-5 uppercase letters');
        } else {
            this.classList.remove('is-invalid');
            hideFieldError(this);
        }
    });
    
    // URLs validation
    urlsInput.addEventListener('input', function() {
        const urls = this.value.split('\n').filter(url => url.trim() !== '');
        const invalidUrls = urls.filter(url => !isValidUrl(url.trim()));
        
        if (invalidUrls.length > 0) {
            this.classList.add('is-invalid');
            showFieldError(this, `Invalid URLs: ${invalidUrls.length} found`);
        } else {
            this.classList.remove('is-invalid');
            hideFieldError(this);
        }
    });
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function showFieldError(field, message) {
    hideFieldError(field);
    const errorDiv = document.createElement('div');
    errorDiv.className = 'invalid-feedback';
    errorDiv.textContent = message;
    field.parentNode.appendChild(errorDiv);
}

function hideFieldError(field) {
    const errorDiv = field.parentNode.querySelector('.invalid-feedback');
    if (errorDiv) {
        errorDiv.remove();
    }
}

function setupTooltips() {
    // Add helpful tooltips
    const tooltips = [
        { selector: '#symbol', title: 'Enter a stock symbol (e.g., AAPL, MSFT, GOOGL)' },
        { selector: '#endpointsFile', title: 'Choose which endpoints configuration to use' },
        { selector: '#urlsInput', title: 'Enter one URL per line. Each URL will generate a schema.' },
        { selector: '#searchInput', title: 'Search schemas by ID, URL, domain, or tags' },
        { selector: '#filterDomain', title: 'Filter by domain (e.g., api.example.com)' },
        { selector: '#filterVersion', title: 'Filter by API version (e.g., v1, v2)' },
        { selector: '#filterSymbol', title: 'Filter by stock symbol (e.g., AAPL)' }
    ];
    
    tooltips.forEach(tooltip => {
        const element = document.querySelector(tooltip.selector);
        if (element) {
            element.setAttribute('title', tooltip.title);
            element.setAttribute('data-bs-toggle', 'tooltip');
        }
    });
}

function setupSearchFunctionality() {
    // Add Enter key support for search
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                performSearch();
            }
        });
    }
    
    // Add real-time search suggestions (optional)
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                if (this.value.length > 2) {
                    // Could add auto-suggestions here
                    console.log('Searching for:', this.value);
                }
            }, 300);
        });
    }
}

function setupSchemaEditor() {
    // Schema editor functionality
    let currentSchemaData = null;
    let currentFilename = null;
    
    // Save schema button
    const saveSchemaBtn = document.getElementById('saveSchema');
    if (saveSchemaBtn) {
        saveSchemaBtn.addEventListener('click', function() {
            if (!currentFilename) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            const editorContent = document.getElementById('schemaEditor').value;
            try {
                const parsedSchema = JSON.parse(editorContent);
                
                fetch(`/api/schema/${currentFilename}/edit`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(parsedSchema)
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        showNotification('Schema saved successfully!', 'success');
                        currentSchemaData = parsedSchema;
                        // Update the view tab
                        document.getElementById('schemaContent').textContent = JSON.stringify(parsedSchema, null, 2);
                    } else {
                        showNotification('Error saving schema: ' + data.error, 'error');
                    }
                })
                .catch(error => {
                    showNotification('Error saving schema: ' + error.message, 'error');
                });
            } catch (error) {
                showNotification('Invalid JSON: ' + error.message, 'error');
            }
        });
    }
    
    // Reset schema button
    const resetSchemaBtn = document.getElementById('resetSchema');
    if (resetSchemaBtn) {
        resetSchemaBtn.addEventListener('click', function() {
            if (currentSchemaData) {
                document.getElementById('schemaEditor').value = JSON.stringify(currentSchemaData, null, 2);
                showNotification('Schema reset to original', 'info');
            }
        });
    }
    
    // Format JSON button
    const formatSchemaBtn = document.getElementById('formatSchema');
    if (formatSchemaBtn) {
        formatSchemaBtn.addEventListener('click', function() {
            const editorContent = document.getElementById('schemaEditor').value;
            try {
                const parsedSchema = JSON.parse(editorContent);
                document.getElementById('schemaEditor').value = JSON.stringify(parsedSchema, null, 2);
                showNotification('JSON formatted successfully!', 'success');
            } catch (error) {
                showNotification('Invalid JSON: ' + error.message, 'error');
            }
        });
    }
    
    // Copy to clipboard button
    const copySchemaBtn = document.getElementById('copySchema');
    if (copySchemaBtn) {
        copySchemaBtn.addEventListener('click', function() {
            const schemaContent = document.getElementById('schemaContent').textContent;
            navigator.clipboard.writeText(schemaContent).then(() => {
                showNotification('Schema copied to clipboard!', 'success');
            }).catch(() => {
                showNotification('Failed to copy to clipboard', 'error');
            });
        });
    }
    
    // Validate schema button
    const validateSchemaBtn = document.getElementById('validateSchema');
    if (validateSchemaBtn) {
        validateSchemaBtn.addEventListener('click', function() {
            if (!currentFilename) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            const editorContent = document.getElementById('schemaEditor').value;
            try {
                const parsedSchema = JSON.parse(editorContent);
                
                fetch(`/api/schema/${currentFilename}/validate`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(parsedSchema)
                })
                .then(response => response.json())
                .then(data => {
                    displayValidationResults(data);
                })
                .catch(error => {
                    showNotification('Error validating schema: ' + error.message, 'error');
                });
            } catch (error) {
                showNotification('Invalid JSON: ' + error.message, 'error');
            }
        });
    }
    
    // Generate visual button
    const generateVisualBtn = document.getElementById('generateVisual');
    if (generateVisualBtn) {
        generateVisualBtn.addEventListener('click', function() {
            if (!currentSchemaData) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            generateVisualSchema(currentSchemaData);
        });
    }
    
    // Graph generation buttons
    setupGraphButtons();
    
    // Store current schema data globally for editor functions
    window.setCurrentSchemaData = function(schemaData, filename) {
        currentSchemaData = schemaData;
        currentFilename = filename;
        window.currentSchemaData = schemaData; // Make globally accessible for graphs
        
        // Update editor content
        const editor = document.getElementById('schemaEditor');
        if (editor) {
            editor.value = JSON.stringify(schemaData, null, 2);
        }
    };
    
    // Make currentSchemaData globally accessible for graph functions
    window.currentSchemaData = null;
}

function displayValidationResults(validationData) {
    const validationResults = document.getElementById('validationResults');
    
    let html = '<div class="validation-results">';
    
    // Validation status
    const statusClass = validationData.valid ? 'success' : 'danger';
    const statusIcon = validationData.valid ? 'check-circle' : 'exclamation-triangle';
    
    html += `
        <div class="alert alert-${statusClass}">
            <i class="fas fa-${statusIcon}"></i>
            <strong>Schema ${validationData.valid ? 'Valid' : 'Invalid'}</strong>
        </div>
    `;
    
    // Errors
    if (validationData.errors && validationData.errors.length > 0) {
        html += '<h6 class="text-danger"><i class="fas fa-times-circle"></i> Errors:</h6>';
        html += '<ul class="list-unstyled">';
        validationData.errors.forEach(error => {
            html += `<li class="text-danger"><i class="fas fa-times"></i> ${error}</li>`;
        });
        html += '</ul>';
    }
    
    // Warnings
    if (validationData.warnings && validationData.warnings.length > 0) {
        html += '<h6 class="text-warning"><i class="fas fa-exclamation-triangle"></i> Warnings:</h6>';
        html += '<ul class="list-unstyled">';
        validationData.warnings.forEach(warning => {
            html += `<li class="text-warning"><i class="fas fa-exclamation"></i> ${warning}</li>`;
        });
        html += '</ul>';
    }
    
    // Statistics
    if (validationData.stats) {
        html += '<h6 class="text-info"><i class="fas fa-chart-bar"></i> Schema Statistics:</h6>';
        html += '<div class="row">';
        html += `
            <div class="col-md-6">
                <table class="table table-sm">
                    <tr><td><strong>Total Fields:</strong></td><td>${validationData.stats.total_fields}</td></tr>
                    <tr><td><strong>Nested Objects:</strong></td><td>${validationData.stats.nested_objects}</td></tr>
                    <tr><td><strong>Arrays:</strong></td><td>${validationData.stats.arrays}</td></tr>
                </table>
            </div>
            <div class="col-md-6">
                <table class="table table-sm">
                    <tr><td><strong>Primitive Types:</strong></td><td>${validationData.stats.primitive_types}</td></tr>
                    <tr><td><strong>Max Depth:</strong></td><td>${validationData.stats.max_depth}</td></tr>
                </table>
            </div>
        </div>
        `;
        
        // Field types breakdown
        if (validationData.stats.field_types && Object.keys(validationData.stats.field_types).length > 0) {
            html += '<h6 class="text-primary">Field Types:</h6>';
            html += '<div class="d-flex flex-wrap gap-1">';
            Object.entries(validationData.stats.field_types).forEach(([type, count]) => {
                html += `<span class="badge bg-primary">${type}: ${count}</span>`;
            });
            html += '</div>';
        }
    }
    
    html += '</div>';
    validationResults.innerHTML = html;
}

function generateVisualSchema(schemaData) {
    const visualEditor = document.getElementById('visualEditor');
    
    // Simple visual representation
    let html = '<div class="visual-schema-tree">';
    html += '<h6 class="text-primary mb-3"><i class="fas fa-project-diagram"></i> Schema Structure:</h6>';
    
    if (schemaData.schema) {
        html += generateSchemaTree(schemaData.schema, 0);
    } else {
        html += '<p class="text-muted">No schema data available</p>';
    }
    
    html += '</div>';
    visualEditor.innerHTML = html;
}

function generateSchemaTree(obj, depth = 0) {
    let html = '';
    const indent = '  '.repeat(depth);
    
    if (typeof obj === 'object' && obj !== null) {
        Object.entries(obj).forEach(([key, value]) => {
            const typeIcon = getTypeIcon(value);
            const typeClass = getTypeClass(value);
            
            html += `
                <div class="schema-tree-item" style="margin-left: ${depth * 20}px;">
                    <div class="d-flex align-items-center">
                        <i class="fas fa-${typeIcon} text-${typeClass} me-2"></i>
                        <strong>${key}</strong>
                        <span class="badge bg-${typeClass} ms-2">${getTypeName(value)}</span>
                    </div>
                </div>
            `;
            
            if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
                html += generateSchemaTree(value, depth + 1);
            }
        });
    }
    
    return html;
}

function getTypeIcon(value) {
    if (typeof value === 'string') {
        if (value === 'string') return 'font';
        if (value === 'number') return 'hashtag';
        if (value === 'boolean') return 'toggle-on';
        if (value === 'null') return 'ban';
        return 'tag';
    }
    if (typeof value === 'object') {
        if (value.type === 'array') return 'list';
        return 'folder';
    }
    return 'question';
}

function getTypeClass(value) {
    if (typeof value === 'string') {
        if (value === 'string') return 'success';
        if (value === 'number') return 'primary';
        if (value === 'boolean') return 'warning';
        if (value === 'null') return 'secondary';
        return 'info';
    }
    if (typeof value === 'object') {
        if (value.type === 'array') return 'info';
        return 'dark';
    }
    return 'secondary';
}

function getTypeName(value) {
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
        if (value.type === 'array') return 'array';
        return 'object';
    }
    return typeof value;
}

function setupGraphButtons() {
    let currentGraphType = null;
    let currentGraphData = null;
    
    // Tree Graph Button
    const treeGraphBtn = document.getElementById('generateTreeGraph');
    if (treeGraphBtn) {
        treeGraphBtn.addEventListener('click', function() {
            if (!window.currentSchemaData) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            currentGraphType = 'tree';
            generateTreeGraph(window.currentSchemaData);
            updateGraphButtons('tree');
        });
    }
    
    // Network Graph Button
    const networkGraphBtn = document.getElementById('generateNetworkGraph');
    if (networkGraphBtn) {
        networkGraphBtn.addEventListener('click', function() {
            if (!window.currentSchemaData) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            currentGraphType = 'network';
            generateNetworkGraph(window.currentSchemaData);
            updateGraphButtons('network');
        });
    }
    
    // Statistics Chart Button
    const statsChartBtn = document.getElementById('generateStatsChart');
    if (statsChartBtn) {
        statsChartBtn.addEventListener('click', function() {
            if (!window.currentSchemaData) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            currentGraphType = 'stats';
            generateStatsChart(window.currentSchemaData);
            updateGraphButtons('stats');
        });
    }
    
    // Flow Chart Button
    const flowChartBtn = document.getElementById('generateFlowChart');
    if (flowChartBtn) {
        flowChartBtn.addEventListener('click', function() {
            if (!window.currentSchemaData) {
                showNotification('No schema loaded', 'error');
                return;
            }
            
            currentGraphType = 'flow';
            generateFlowChart(window.currentSchemaData);
            updateGraphButtons('flow');
        });
    }
    
    // Export Graph Button
    const exportGraphBtn = document.getElementById('exportGraph');
    if (exportGraphBtn) {
        exportGraphBtn.addEventListener('click', function() {
            if (!currentGraphType) {
                showNotification('No graph to export', 'error');
                return;
            }
            exportGraph(currentGraphType);
        });
    }
    
    // Fullscreen Graph Button
    const fullscreenGraphBtn = document.getElementById('fullscreenGraph');
    if (fullscreenGraphBtn) {
        fullscreenGraphBtn.addEventListener('click', function() {
            if (!currentGraphType) {
                showNotification('No graph to display', 'error');
                return;
            }
            showFullscreenGraph(currentGraphType);
        });
    }
    
    function updateGraphButtons(activeType) {
        // Reset all buttons
        document.querySelectorAll('#visual-pane .btn-group .btn').forEach(btn => {
            btn.classList.remove('hippo-btn-primary');
            btn.classList.add('hippo-btn-outline');
        });
        
        // Set active button
        const activeBtn = document.querySelector(`#generate${activeType.charAt(0).toUpperCase() + activeType.slice(1)}Graph`);
        if (activeBtn) {
            activeBtn.classList.remove('hippo-btn-outline');
            activeBtn.classList.add('hippo-btn-primary');
        }
        
        // Enable export and fullscreen buttons
        document.getElementById('exportGraph').disabled = false;
        document.getElementById('fullscreenGraph').disabled = false;
        
        // Show graph info
        document.getElementById('graphInfo').style.display = 'block';
    }
}

function generateTreeGraph(schemaData) {
    const container = document.getElementById('graphContainer');
    container.innerHTML = '';
    
    if (!schemaData.schema) {
        container.innerHTML = '<div class="text-center text-muted p-5">No schema data available</div>';
        return;
    }
    
    const width = container.offsetWidth;
    const height = Math.max(400, container.offsetHeight);
    
    // Create SVG
    const svg = d3.select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height);
    
    // Create tooltip
    const tooltip = d3.select('body').append('div')
        .attr('class', 'graph-tooltip');
    
    // Parse schema into tree structure
    const treeData = parseSchemaToTree(schemaData.schema);
    
    // Create tree layout
    const tree = d3.tree()
        .size([width - 100, height - 100]);
    
    const root = d3.hierarchy(treeData);
    tree(root);
    
    // Create links
    svg.selectAll('.link')
        .data(root.links())
        .enter().append('path')
        .attr('class', 'graph-link')
        .attr('d', d3.linkVertical()
            .x(d => d.x + 50)
            .y(d => d.y + 50));
    
    // Create nodes
    const node = svg.selectAll('.node')
        .data(root.descendants())
        .enter().append('g')
        .attr('class', 'graph-node')
        .attr('transform', d => `translate(${d.x + 50},${d.y + 50})`)
        .on('mouseover', function(event, d) {
            tooltip.style('opacity', 1)
                .html(`
                    <strong>${d.data.name}</strong><br>
                    Type: ${d.data.type}<br>
                    ${d.data.description ? `Description: ${d.data.description}` : ''}
                `)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        })
        .on('mouseout', function() {
            tooltip.style('opacity', 0);
        });
    
    // Add circles for nodes
    node.append('circle')
        .attr('r', d => getNodeRadius(d.data.type))
        .attr('fill', d => getNodeColor(d.data.type))
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
    
    // Add text labels
    node.append('text')
        .attr('class', 'graph-text')
        .attr('dy', '0.35em')
        .attr('y', d => d.children ? -20 : 20)
        .style('text-anchor', 'middle')
        .text(d => d.data.name.length > 15 ? d.data.name.substring(0, 15) + '...' : d.data.name);
    
    // Update graph info
    updateGraphInfo('Tree Graph', root.descendants().length, root.links().length, getMaxDepth(root));
}

function generateNetworkGraph(schemaData) {
    const container = document.getElementById('graphContainer');
    container.innerHTML = '';
    
    if (!schemaData.schema) {
        container.innerHTML = '<div class="text-center text-muted p-5">No schema data available</div>';
        return;
    }
    
    const width = container.offsetWidth;
    const height = Math.max(400, container.offsetHeight);
    
    // Create SVG
    const svg = d3.select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height);
    
    // Create tooltip
    const tooltip = d3.select('body').append('div')
        .attr('class', 'graph-tooltip');
    
    // Parse schema into network structure
    const networkData = parseSchemaToNetwork(schemaData.schema);
    
    // Create force simulation
    const simulation = d3.forceSimulation(networkData.nodes)
        .force('link', d3.forceLink(networkData.links).id(d => d.id).distance(100))
        .force('charge', d3.forceManyBody().strength(-300))
        .force('center', d3.forceCenter(width / 2, height / 2));
    
    // Create links
    const link = svg.append('g')
        .selectAll('line')
        .data(networkData.links)
        .enter().append('line')
        .attr('class', 'graph-link');
    
    // Create nodes
    const node = svg.append('g')
        .selectAll('g')
        .data(networkData.nodes)
        .enter().append('g')
        .attr('class', 'graph-node')
        .call(d3.drag()
            .on('start', dragstarted)
            .on('drag', dragged)
            .on('end', dragended))
        .on('mouseover', function(event, d) {
            tooltip.style('opacity', 1)
                .html(`
                    <strong>${d.name}</strong><br>
                    Type: ${d.type}<br>
                    Connections: ${d.connections || 0}
                `)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        })
        .on('mouseout', function() {
            tooltip.style('opacity', 0);
        });
    
    // Add circles for nodes
    node.append('circle')
        .attr('r', d => getNodeRadius(d.type))
        .attr('fill', d => getNodeColor(d.type))
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
    
    // Add text labels
    node.append('text')
        .attr('class', 'graph-text')
        .attr('dy', '0.35em')
        .style('text-anchor', 'middle')
        .text(d => d.name.length > 10 ? d.name.substring(0, 10) + '...' : d.name);
    
    // Update positions
    simulation.on('tick', () => {
        link
            .attr('x1', d => d.source.x)
            .attr('y1', d => d.source.y)
            .attr('x2', d => d.target.x)
            .attr('y2', d => d.target.y);
        
        node.attr('transform', d => `translate(${d.x},${d.y})`);
    });
    
    // Drag functions
    function dragstarted(event, d) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }
    
    function dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }
    
    function dragended(event, d) {
        if (!event.active) simulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }
    
    // Update graph info
    updateGraphInfo('Network Graph', networkData.nodes.length, networkData.links.length, 0);
}

function generateStatsChart(schemaData) {
    const container = document.getElementById('graphContainer');
    container.innerHTML = '';
    
    if (!schemaData.schema) {
        container.innerHTML = '<div class="text-center text-muted p-5">No schema data available</div>';
        return;
    }
    
    // Create canvas for Chart.js
    const canvas = document.createElement('canvas');
    canvas.width = container.offsetWidth;
    canvas.height = 300;
    container.appendChild(canvas);
    
    // Analyze schema statistics
    const stats = analyzeSchemaStats(schemaData.schema);
    
    // Create pie chart
    const ctx = canvas.getContext('2d');
    const chart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(stats.typeDistribution),
            datasets: [{
                data: Object.values(stats.typeDistribution),
                backgroundColor: [
                    '#6366f1', '#f59e0b', '#10b981', '#ef4444', '#8b5cf6',
                    '#06b6d4', '#84cc16', '#f97316', '#ec4899', '#6b7280'
                ],
                borderWidth: 2,
                borderColor: '#fff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 20,
                        usePointStyle: true
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = ((context.parsed / total) * 100).toFixed(1);
                            return `${context.label}: ${context.parsed} (${percentage}%)`;
                        }
                    }
                }
            }
        }
    });
    
    // Add additional statistics
    const statsDiv = document.createElement('div');
    statsDiv.className = 'mt-3';
    statsDiv.innerHTML = `
        <div class="row text-center">
            <div class="col-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title text-primary">${stats.totalFields}</h5>
                        <p class="card-text small">Total Fields</p>
                    </div>
                </div>
            </div>
            <div class="col-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title text-success">${stats.nestedObjects}</h5>
                        <p class="card-text small">Nested Objects</p>
                    </div>
                </div>
            </div>
            <div class="col-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title text-warning">${stats.arrays}</h5>
                        <p class="card-text small">Arrays</p>
                    </div>
                </div>
            </div>
            <div class="col-3">
                <div class="card">
                    <div class="card-body">
                        <h5 class="card-title text-info">${stats.maxDepth}</h5>
                        <p class="card-text small">Max Depth</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    container.appendChild(statsDiv);
    
    // Update graph info
    updateGraphInfo('Statistics Chart', stats.totalFields, 0, stats.maxDepth);
}

function generateFlowChart(schemaData) {
    const container = document.getElementById('graphContainer');
    container.innerHTML = '';
    
    if (!schemaData.schema) {
        container.innerHTML = '<div class="text-center text-muted p-5">No schema data available</div>';
        return;
    }
    
    const width = container.offsetWidth;
    const height = Math.max(400, container.offsetHeight);
    
    // Create SVG
    const svg = d3.select(container)
        .append('svg')
        .attr('width', width)
        .attr('height', height);
    
    // Create tooltip
    const tooltip = d3.select('body').append('div')
        .attr('class', 'graph-tooltip');
    
    // Parse schema into flow structure
    const flowData = parseSchemaToFlow(schemaData.schema);
    
    // Create flow layout
    const nodes = flowData.nodes;
    const links = flowData.links;
    
    // Position nodes in a flow layout
    const nodeWidth = 120;
    const nodeHeight = 60;
    const spacing = 150;
    
    nodes.forEach((node, i) => {
        node.x = (i % 3) * spacing + 100;
        node.y = Math.floor(i / 3) * spacing + 100;
    });
    
    // Create links
    svg.selectAll('.flow-link')
        .data(links)
        .enter().append('path')
        .attr('class', 'graph-link')
        .attr('d', d => {
            const source = d.source;
            const target = d.target;
            return `M ${source.x + nodeWidth/2} ${source.y + nodeHeight} 
                    L ${target.x + nodeWidth/2} ${target.y}`;
        })
        .attr('marker-end', 'url(#arrowhead)');
    
    // Add arrow marker
    svg.append('defs').append('marker')
        .attr('id', 'arrowhead')
        .attr('viewBox', '0 -5 10 10')
        .attr('refX', 8)
        .attr('refY', 0)
        .attr('markerWidth', 6)
        .attr('markerHeight', 6)
        .attr('orient', 'auto')
        .append('path')
        .attr('d', 'M0,-5L10,0L0,5')
        .attr('fill', '#6c757d');
    
    // Create nodes
    const node = svg.selectAll('.flow-node')
        .data(nodes)
        .enter().append('g')
        .attr('class', 'graph-node')
        .attr('transform', d => `translate(${d.x},${d.y})`)
        .on('mouseover', function(event, d) {
            tooltip.style('opacity', 1)
                .html(`
                    <strong>${d.name}</strong><br>
                    Type: ${d.type}<br>
                    ${d.description || ''}
                `)
                .style('left', (event.pageX + 10) + 'px')
                .style('top', (event.pageY - 10) + 'px');
        })
        .on('mouseout', function() {
            tooltip.style('opacity', 0);
        });
    
    // Add rectangles for nodes
    node.append('rect')
        .attr('width', nodeWidth)
        .attr('height', nodeHeight)
        .attr('rx', 8)
        .attr('fill', d => getNodeColor(d.type))
        .attr('stroke', '#fff')
        .attr('stroke-width', 2);
    
    // Add text labels
    node.append('text')
        .attr('class', 'graph-text')
        .attr('x', nodeWidth / 2)
        .attr('y', nodeHeight / 2)
        .style('text-anchor', 'middle')
        .style('dominant-baseline', 'central')
        .text(d => d.name.length > 12 ? d.name.substring(0, 12) + '...' : d.name);
    
    // Update graph info
    updateGraphInfo('Flow Chart', nodes.length, links.length, 0);
}

// Helper functions for graph generation
function parseSchemaToTree(schema, name = 'root', depth = 0) {
    if (typeof schema === 'string') {
        return { name, type: schema, description: '', depth };
    }
    
    if (typeof schema === 'object' && schema !== null) {
        if (schema.type === 'array') {
            return {
                name,
                type: 'array',
                description: `Array of ${schema.items ? typeof schema.items : 'items'}`,
                depth,
                children: schema.items ? [parseSchemaToTree(schema.items, 'items', depth + 1)] : []
            };
        }
        
        const children = [];
        Object.entries(schema).forEach(([key, value]) => {
            children.push(parseSchemaToTree(value, key, depth + 1));
        });
        
        return {
            name,
            type: 'object',
            description: `${children.length} properties`,
            depth,
            children
        };
    }
    
    return { name, type: typeof schema, description: '', depth };
}

function parseSchemaToNetwork(schema) {
    const nodes = [];
    const links = [];
    const nodeMap = new Map();
    let nodeId = 0;
    
    function processSchema(obj, name = 'root', parentId = null) {
        const currentNodeId = nodeId++;
        const node = {
            id: currentNodeId,
            name,
            type: typeof obj === 'object' && obj !== null ? 'object' : typeof obj,
            connections: 0
        };
        
        nodes.push(node);
        nodeMap.set(name, currentNodeId);
        
        if (parentId !== null) {
            links.push({ source: parentId, target: currentNodeId });
        }
        
        if (typeof obj === 'object' && obj !== null) {
            Object.entries(obj).forEach(([key, value]) => {
                processSchema(value, key, currentNodeId);
            });
        }
        
        return currentNodeId;
    }
    
    processSchema(schema);
    
    // Count connections
    links.forEach(link => {
        nodes[link.source].connections++;
        nodes[link.target].connections++;
    });
    
    return { nodes, links };
}

function parseSchemaToFlow(schema) {
    const nodes = [];
    const links = [];
    let nodeId = 0;
    
    function processSchema(obj, name = 'root', parentId = null) {
        const currentNodeId = nodeId++;
        const node = {
            id: currentNodeId,
            name,
            type: typeof obj === 'object' && obj !== null ? 'object' : typeof obj,
            description: typeof obj === 'object' && obj !== null ? `${Object.keys(obj).length} properties` : ''
        };
        
        nodes.push(node);
        
        if (parentId !== null) {
            links.push({ source: parentId, target: currentNodeId });
        }
        
        if (typeof obj === 'object' && obj !== null) {
            Object.entries(obj).forEach(([key, value]) => {
                processSchema(value, key, currentNodeId);
            });
        }
        
        return currentNodeId;
    }
    
    processSchema(schema);
    
    return { nodes, links };
}

function analyzeSchemaStats(schema) {
    const stats = {
        totalFields: 0,
        nestedObjects: 0,
        arrays: 0,
        maxDepth: 0,
        typeDistribution: {}
    };
    
    function analyze(obj, depth = 0) {
        stats.maxDepth = Math.max(stats.maxDepth, depth);
        
        if (typeof obj === 'string') {
            stats.totalFields++;
            stats.typeDistribution[obj] = (stats.typeDistribution[obj] || 0) + 1;
        } else if (typeof obj === 'object' && obj !== null) {
            if (obj.type === 'array') {
                stats.arrays++;
                stats.totalFields++;
                stats.typeDistribution['array'] = (stats.typeDistribution['array'] || 0) + 1;
            } else {
                stats.nestedObjects++;
                Object.entries(obj).forEach(([key, value]) => {
                    analyze(value, depth + 1);
                });
            }
        } else {
            stats.totalFields++;
            stats.typeDistribution[typeof obj] = (stats.typeDistribution[typeof obj] || 0) + 1;
        }
    }
    
    analyze(schema);
    return stats;
}

function getNodeRadius(type) {
    const radiusMap = {
        'string': 8,
        'number': 8,
        'boolean': 6,
        'array': 12,
        'object': 10,
        'null': 4
    };
    return radiusMap[type] || 8;
}

function getNodeColor(type) {
    const colorMap = {
        'string': '#10b981',
        'number': '#6366f1',
        'boolean': '#f59e0b',
        'array': '#8b5cf6',
        'object': '#ef4444',
        'null': '#6b7280'
    };
    return colorMap[type] || '#6b7280';
}

function getMaxDepth(root) {
    let maxDepth = 0;
    root.each(d => {
        maxDepth = Math.max(maxDepth, d.depth);
    });
    return maxDepth;
}

function updateGraphInfo(type, nodes, edges, depth) {
    document.getElementById('nodeCount').textContent = nodes;
    document.getElementById('edgeCount').textContent = edges;
    document.getElementById('maxDepth').textContent = depth;
    document.getElementById('graphType').textContent = type;
    document.getElementById('complexity').textContent = getComplexityLevel(nodes, edges);
    document.getElementById('graphSize').textContent = getSizeLevel(nodes);
}

function getComplexityLevel(nodes, edges) {
    const ratio = edges / nodes;
    if (ratio < 0.5) return 'Low';
    if (ratio < 1.5) return 'Medium';
    return 'High';
}

function getSizeLevel(nodes) {
    if (nodes < 10) return 'Small';
    if (nodes < 50) return 'Medium';
    return 'Large';
}

function exportGraph(type) {
    const container = document.getElementById('graphContainer');
    const svg = container.querySelector('svg');
    
    if (!svg) {
        showNotification('No graph to export', 'error');
        return;
    }
    
    // Create a copy of the SVG
    const svgClone = svg.cloneNode(true);
    svgClone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    
    // Convert to blob and download
    const svgData = new XMLSerializer().serializeToString(svgClone);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema_${type}_graph.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification(`Graph exported as ${type}_graph.svg`, 'success');
}

function showFullscreenGraph(type) {
    // Create fullscreen modal
    const modal = document.createElement('div');
    modal.className = 'graph-fullscreen-modal';
    modal.innerHTML = `
        <div class="graph-fullscreen-content">
            <button class="graph-fullscreen-close" onclick="this.parentElement.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
            <div id="fullscreenGraphContainer" style="width: 100%; height: 100%;"></div>
        </div>
    `;
    
    document.body.appendChild(modal);
    modal.classList.add('show');
    
    // Generate graph in fullscreen
    const container = document.getElementById('fullscreenGraphContainer');
    const originalContainer = document.getElementById('graphContainer');
    
    // Copy the current graph to fullscreen
    const svg = originalContainer.querySelector('svg');
    if (svg) {
        const svgClone = svg.cloneNode(true);
        svgClone.setAttribute('width', '100%');
        svgClone.setAttribute('height', '100%');
        container.appendChild(svgClone);
    }
}

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + Enter to submit form
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        const activeTab = document.querySelector('.nav-link.active');
        if (activeTab) {
            const formId = activeTab.getAttribute('data-bs-target').replace('#', '') + 'Form';
            const form = document.getElementById(formId);
            if (form) {
                form.dispatchEvent(new Event('submit'));
            }
        }
    }
    
    // Escape to clear results
    if (e.key === 'Escape') {
        hideResults();
    }
}

function saveSchemaToLocalStorage(filename, schemaData) {
    try {
        const savedSchemas = getSavedSchemas();
        savedSchemas[filename] = {
            data: schemaData,
            timestamp: new Date().toISOString(),
            filename: filename,
            size: JSON.stringify(schemaData).length
        };
        localStorage.setItem('schema_generator_schemas', JSON.stringify(savedSchemas));
        
        // Show success notification
        showNotification(`Schema ${filename} saved successfully!`, 'success');
        console.log(`Saved schema ${filename} to localStorage`);
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        showNotification('Error saving schema to local storage', 'error');
    }
}

function getSavedSchemas() {
    try {
        const saved = localStorage.getItem('schema_generator_schemas');
        return saved ? JSON.parse(saved) : {};
    } catch (error) {
        console.error('Error reading from localStorage:', error);
        return {};
    }
}

function loadSavedSchemas() {
    const savedSchemas = getSavedSchemas();
    const schemasList = document.getElementById('schemasList');
    
    if (Object.keys(savedSchemas).length === 0) {
        schemasList.innerHTML = '<p class="text-muted"><i class="fas fa-info-circle"></i> No schemas generated yet.</p>';
        return;
    }
    
    let html = '<h6 class="text-primary mb-3"><i class="fas fa-save"></i> Saved Schemas:</h6>';
    
    // Sort by timestamp (newest first)
    const sortedSchemas = Object.values(savedSchemas).sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    sortedSchemas.forEach(schema => {
        const date = new Date(schema.timestamp).toLocaleString();
        const size = formatFileSize(schema.size || 0);
        const url = schema.data.url || 'Unknown URL';
        const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
        
        html += `
            <div class="schema-item saved-schema" onclick="viewSavedSchema('${schema.filename}')">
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
                        <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); downloadSavedSchema('${schema.filename}')" title="Download">
                            <i class="fas fa-download"></i>
                        </button>
                        <button class="btn hippo-btn-danger btn-sm" onclick="event.stopPropagation(); deleteSavedSchema('${schema.filename}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            </div>
        `;
    });
    
    schemasList.innerHTML = html;
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function viewSavedSchema(filename) {
    const savedSchemas = getSavedSchemas();
    const schema = savedSchemas[filename];
    
    if (!schema) return;
    
    // Remove active class from all items
    document.querySelectorAll('.schema-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to clicked item with animation
    const clickedItem = event.currentTarget;
    clickedItem.classList.add('active');
    
    // Animate schema viewer appearance
    const schemaViewer = document.getElementById('schemaViewer');
    const schemaContent = document.getElementById('schemaContent');
    const downloadBtn = document.getElementById('downloadSchema');
    
    schemaContent.textContent = JSON.stringify(schema.data, null, 2);
    downloadBtn.onclick = () => downloadSavedSchema(filename);
    
    schemaViewer.style.display = 'block';
    schemaViewer.style.opacity = '0';
    schemaViewer.style.transform = 'translateY(20px)';
    
    // Animate in
    setTimeout(() => {
        schemaViewer.style.transition = 'all 0.3s ease';
        schemaViewer.style.opacity = '1';
        schemaViewer.style.transform = 'translateY(0)';
    }, 10);
}

function downloadSavedSchema(filename) {
    const savedSchemas = getSavedSchemas();
    const schema = savedSchemas[filename];
    
    if (!schema) return;
    
    const blob = new Blob([JSON.stringify(schema.data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showNotification(`Downloaded ${filename}`, 'success');
}

function deleteSavedSchema(filename) {
    if (confirm(`Are you sure you want to delete ${filename}?`)) {
        const savedSchemas = getSavedSchemas();
        delete savedSchemas[filename];
        localStorage.setItem('schema_generator_schemas', JSON.stringify(savedSchemas));
        loadSavedSchemas();
        
        // Hide schema viewer if it was showing this schema
        const schemaViewer = document.getElementById('schemaViewer');
        schemaViewer.style.display = 'none';
        
        showNotification(`Deleted ${filename}`, 'info');
    }
}

function clearAllSchemas() {
    if (confirm('Are you sure you want to delete ALL saved schemas? This action cannot be undone.')) {
        localStorage.removeItem('schema_generator_schemas');
        loadSchemas();
        
        // Hide schema viewer
        const schemaViewer = document.getElementById('schemaViewer');
        schemaViewer.style.display = 'none';
        
        showNotification('All schemas cleared', 'info');
    }
}

function handleEndpointsSubmit(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const data = {
        endpoints_file: formData.get('endpoints_file'),
        symbol: formData.get('symbol').trim().toUpperCase()
    };
    
    // Validate symbol
    if (!data.symbol || !/^[A-Z]{1,5}$/.test(data.symbol)) {
        showError('Please enter a valid symbol (1-5 uppercase letters)');
        return;
    }
    
    showLoading();
    hideResults();
    
    // Add loading animation to button
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
    submitBtn.disabled = true;
    
    fetch('/api/generate_from_endpoints', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        hideLoading();
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        
        if (data.success) {
            showSuccess(data.message);
            loadSchemas();
            
            // Save each schema to localStorage with progress
            let savedCount = 0;
            data.schema_files.forEach((filename, index) => {
                fetch(`/api/schema/${filename}`)
                .then(response => response.json())
                .then(schemaData => {
                    saveSchemaToLocalStorage(filename, schemaData);
                    savedCount++;
                    
                    if (savedCount === data.schema_files.length) {
                        showNotification(`All ${savedCount} schemas saved successfully!`, 'success');
                    }
                })
                .catch(error => {
                    console.error('Error saving schema:', error);
                    showNotification(`Error saving ${filename}`, 'error');
                });
            });
        } else {
            showError(data.error);
        }
    })
    .catch(error => {
        hideLoading();
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        showError('Network error: ' + error.message);
    });
}

function handleUrlsSubmit(e) {
    e.preventDefault();
    
    const urlsText = document.getElementById('urlsInput').value;
    const urls = urlsText.split('\n').filter(url => url.trim() !== '');
    
    if (urls.length === 0) {
        showError('Please enter at least one URL');
        return;
    }
    
    // Validate URLs
    const invalidUrls = urls.filter(url => !isValidUrl(url.trim()));
    if (invalidUrls.length > 0) {
        showError(`Invalid URLs found: ${invalidUrls.join(', ')}`);
        return;
    }
    
    const data = { urls: urls };
    
    showLoading();
    hideResults();
    
    // Add loading animation to button
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
    submitBtn.disabled = true;
    
    fetch('/api/generate_from_urls', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        hideLoading();
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        
        if (data.success) {
            showSuccess(data.message);
            loadSchemas();
            
            // Save each schema to localStorage with progress
            let savedCount = 0;
            data.schema_files.forEach((filename, index) => {
                fetch(`/api/schema/${filename}`)
                .then(response => response.json())
                .then(schemaData => {
                    saveSchemaToLocalStorage(filename, schemaData);
                    savedCount++;
                    
                    if (savedCount === data.schema_files.length) {
                        showNotification(`All ${savedCount} schemas saved successfully!`, 'success');
                    }
                })
                .catch(error => {
                    console.error('Error saving schema:', error);
                    showNotification(`Error saving ${filename}`, 'error');
                });
            });
        } else {
            showError(data.error);
        }
    })
    .catch(error => {
        hideLoading();
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
        showError('Network error: ' + error.message);
    });
}

async function loadSchemas() {
    try {
        // Load both saved schemas and indexed schemas
        const [savedSchemas, indexedResponse] = await Promise.all([
            Promise.resolve(getSavedSchemas()),
            fetch('/api/schemas/index')
        ]);
        
        const indexedData = await indexedResponse.json();
        const schemasList = document.getElementById('schemasList');
        
        let html = '';
        
        // Show saved schemas first
        if (Object.keys(savedSchemas).length > 0) {
            html += '<h6 class="text-primary mb-3"><i class="fas fa-save"></i> Saved Schemas:</h6>';
            
            // Sort by timestamp (newest first)
            const sortedSchemas = Object.values(savedSchemas).sort((a, b) => 
                new Date(b.timestamp) - new Date(a.timestamp)
            );
            
            sortedSchemas.forEach(schema => {
                const date = new Date(schema.timestamp).toLocaleString();
                const size = formatFileSize(schema.size || 0);
                const url = schema.data.url || 'Unknown URL';
                const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
                
                html += `
                    <div class="schema-item saved-schema" onclick="viewSavedSchema('${schema.filename}')">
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
                                <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); downloadSavedSchema('${schema.filename}')" title="Download">
                                    <i class="fas fa-download"></i>
                                </button>
                                <button class="btn hippo-btn-danger btn-sm" onclick="event.stopPropagation(); deleteSavedSchema('${schema.filename}')" title="Delete">
                                    <i class="fas fa-trash"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        // Show indexed schemas with enhanced information
        if (indexedData.schemas && indexedData.schemas.length > 0) {
            if (html) html += '<hr class="my-3">';
            html += '<h6 class="text-info mb-3"><i class="fas fa-database"></i> Indexed Schemas:</h6>';
            
            indexedData.schemas.forEach(schemaInfo => {
                const url = schemaInfo.url || 'Unknown URL';
                const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
                const domain = schemaInfo.domain || 'Unknown';
                const resourceType = schemaInfo.resource_type || 'api';
                const tags = schemaInfo.tags ? schemaInfo.tags.slice(0, 3).join(', ') : '';
                
                html += `
                    <div class="schema-item indexed-schema" onclick="viewSchemaById('${schemaInfo.id}')">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="flex-grow-1">
                                <div class="d-flex align-items-center mb-1">
                                    <i class="fas fa-tag text-info me-2"></i>
                                    <span class="fw-semibold">${schemaInfo.id}</span>
                                    <span class="badge bg-secondary ms-2">${domain}</span>
                                </div>
                                <small class="text-muted d-block">${shortUrl}</small>
                                <div class="d-flex gap-3 mt-1">
                                    <small class="text-muted"><i class="fas fa-layer-group"></i> ${resourceType}</small>
                                    ${tags ? `<small class="text-muted"><i class="fas fa-tags"></i> ${tags}</small>` : ''}
                                </div>
                            </div>
                            <div class="btn-group" role="group">
                                <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); downloadSchema('${schemaInfo.filename}')" title="Download">
                                    <i class="fas fa-download"></i>
                                </button>
                                <button class="btn hippo-btn-info btn-sm" onclick="event.stopPropagation(); showSchemaInfo('${schemaInfo.id}')" title="Info">
                                    <i class="fas fa-info"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
        }
        
        if (!html) {
            html = '<p class="text-muted"><i class="fas fa-info-circle"></i> No schemas generated yet.</p>';
        }
        
        schemasList.innerHTML = html;
    } catch (error) {
        console.error('Error loading schemas:', error);
        showNotification('Error loading schemas', 'error');
    }
}

function viewSchemaById(schemaId) {
    // Remove active class from all items
    document.querySelectorAll('.schema-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to clicked item
    const clickedItem = event.currentTarget;
    clickedItem.classList.add('active');
    
    fetch(`/api/schema/by-id/${schemaId}`)
    .then(response => response.json())
    .then(data => {
        const schemaViewer = document.getElementById('schemaViewer');
        const schemaContent = document.getElementById('schemaContent');
        const downloadBtn = document.getElementById('downloadSchema');
        
        schemaContent.textContent = JSON.stringify(data.schema_data, null, 2);
        downloadBtn.onclick = () => downloadSchema(data.index_info.filename);
        
        // Set current schema data for editor
        if (window.setCurrentSchemaData) {
            window.setCurrentSchemaData(data.schema_data, data.index_info.filename);
        }
        
        // Animate schema viewer appearance
        schemaViewer.style.display = 'block';
        schemaViewer.style.opacity = '0';
        schemaViewer.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            schemaViewer.style.transition = 'all 0.3s ease';
            schemaViewer.style.opacity = '1';
            schemaViewer.style.transform = 'translateY(0)';
        }, 10);
    })
    .catch(error => {
        console.error('Error loading schema:', error);
        showError('Error loading schema: ' + error.message);
    });
}

function showSchemaInfo(schemaId) {
    fetch(`/api/schema/by-id/${schemaId}`)
    .then(response => response.json())
    .then(data => {
        const indexInfo = data.index_info;
        
        // Create modal content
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
                                        <tr><td><strong>Schema Size:</strong></td><td>${formatFileSize(indexInfo.schema_size)}</td></tr>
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
                            <button type="button" class="btn hippo-btn-outline" onclick="downloadSchema('${indexInfo.filename}')">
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
    })
    .catch(error => {
        console.error('Error loading schema info:', error);
        showNotification('Error loading schema information', 'error');
    });
}

function searchSchemas(query, filters = {}) {
    const params = new URLSearchParams();
    if (query) params.append('q', query);
    if (filters.domain) params.append('domain', filters.domain);
    if (filters.version) params.append('version', filters.version);
    if (filters.symbol) params.append('symbol', filters.symbol);
    if (filters.min_size) params.append('min_size', filters.min_size);
    if (filters.max_size) params.append('max_size', filters.max_size);
    
    return fetch(`/api/schemas/search?${params.toString()}`)
        .then(response => response.json())
        .then(data => {
            console.log('Search results:', data);
            return data;
        })
        .catch(error => {
            console.error('Search error:', error);
            showNotification('Search failed', 'error');
            return { results: [], total_results: 0 };
        });
}

function performSearch() {
    const query = document.getElementById('searchInput').value.trim();
    const filters = {
        domain: document.getElementById('filterDomain').value.trim() || undefined,
        version: document.getElementById('filterVersion').value.trim() || undefined,
        symbol: document.getElementById('filterSymbol').value.trim() || undefined,
        min_size: document.getElementById('filterMinSize').value ? parseInt(document.getElementById('filterMinSize').value) : undefined,
        max_size: document.getElementById('filterMaxSize').value ? parseInt(document.getElementById('filterMaxSize').value) : undefined
    };
    
    // Remove undefined values
    Object.keys(filters).forEach(key => {
        if (filters[key] === undefined) {
            delete filters[key];
        }
    });
    
    if (!query && Object.keys(filters).length === 0) {
        showNotification('Please enter a search query or set filters', 'info');
        return;
    }
    
    // Show loading
    const searchResults = document.getElementById('searchResults');
    const searchResultsList = document.getElementById('searchResultsList');
    const searchCount = document.getElementById('searchCount');
    
    searchResultsList.innerHTML = '<div class="text-center"><div class="spinner-border spinner-border-sm text-primary"></div> Searching...</div>';
    searchResults.style.display = 'block';
    
    searchSchemas(query, filters)
        .then(data => {
            searchCount.textContent = data.total_results;
            
            if (data.results.length === 0) {
                searchResultsList.innerHTML = '<p class="text-muted text-center">No schemas found matching your criteria.</p>';
                return;
            }
            
            let html = '';
            data.results.forEach(result => {
                const url = result.url || 'Unknown URL';
                const shortUrl = url.length > 40 ? url.substring(0, 40) + '...' : url;
                const domain = result.domain || 'Unknown';
                const resourceType = result.resource_type || 'api';
                const tags = result.tags ? result.tags.slice(0, 3).join(', ') : '';
                const score = result.search_score || 0;
                
                html += `
                    <div class="schema-item search-result" onclick="viewSchemaById('${result.id}')">
                        <div class="d-flex justify-content-between align-items-center">
                            <div class="flex-grow-1">
                                <div class="d-flex align-items-center mb-1">
                                    <i class="fas fa-search text-warning me-2"></i>
                                    <span class="fw-semibold">${result.id}</span>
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
                                <button class="btn hippo-btn-outline btn-sm" onclick="event.stopPropagation(); downloadSchema('${result.filename}')" title="Download">
                                    <i class="fas fa-download"></i>
                                </button>
                                <button class="btn hippo-btn-info btn-sm" onclick="event.stopPropagation(); showSchemaInfo('${result.id}')" title="Info">
                                    <i class="fas fa-info"></i>
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            });
            
            searchResultsList.innerHTML = html;
        })
        .catch(error => {
            searchResultsList.innerHTML = '<p class="text-danger text-center">Search failed. Please try again.</p>';
            console.error('Search error:', error);
        });
}

function clearFilters() {
    document.getElementById('searchInput').value = '';
    document.getElementById('filterDomain').value = '';
    document.getElementById('filterVersion').value = '';
    document.getElementById('filterSymbol').value = '';
    document.getElementById('filterMinSize').value = '';
    document.getElementById('filterMaxSize').value = '';
    
    // Hide search results
    document.getElementById('searchResults').style.display = 'none';
    
    // Reload schemas
    loadSchemas();
}

function viewSchema(filename) {
    // Remove active class from all items
    document.querySelectorAll('.schema-item').forEach(item => {
        item.classList.remove('active');
    });
    
    // Add active class to clicked item
    const clickedItem = event.currentTarget;
    clickedItem.classList.add('active');
    
    fetch(`/api/schema/${filename}`)
    .then(response => response.json())
    .then(schema => {
        const schemaViewer = document.getElementById('schemaViewer');
        const schemaContent = document.getElementById('schemaContent');
        const downloadBtn = document.getElementById('downloadSchema');
        
        schemaContent.textContent = JSON.stringify(schema, null, 2);
        downloadBtn.onclick = () => downloadSchema(filename);
        
        // Set current schema data for editor
        if (window.setCurrentSchemaData) {
            window.setCurrentSchemaData(schema, filename);
        }
        
        // Animate schema viewer appearance
        schemaViewer.style.display = 'block';
        schemaViewer.style.opacity = '0';
        schemaViewer.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            schemaViewer.style.transition = 'all 0.3s ease';
            schemaViewer.style.opacity = '1';
            schemaViewer.style.transform = 'translateY(0)';
        }, 10);
    })
    .catch(error => {
        console.error('Error loading schema:', error);
        showError('Error loading schema: ' + error.message);
    });
}

function downloadSchema(filename) {
    window.open(`/api/download/${filename}`, '_blank');
    showNotification(`Downloaded ${filename}`, 'success');
}

function showLoading() {
    const loading = document.getElementById('loading');
    loading.style.display = 'block';
    loading.style.opacity = '0';
    loading.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        loading.style.transition = 'all 0.3s ease';
        loading.style.opacity = '1';
        loading.style.transform = 'translateY(0)';
    }, 10);
}

function hideLoading() {
    const loading = document.getElementById('loading');
    loading.style.opacity = '0';
    loading.style.transform = 'translateY(-20px)';
    
    setTimeout(() => {
        loading.style.display = 'none';
    }, 300);
}

function showSuccess(message) {
    const results = document.getElementById('results');
    const successMessage = document.getElementById('successMessage');
    
    successMessage.textContent = message;
    results.style.display = 'block';
    results.style.opacity = '0';
    results.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        results.style.transition = 'all 0.3s ease';
        results.style.opacity = '1';
        results.style.transform = 'translateY(0)';
    }, 10);
    
    document.getElementById('error').style.display = 'none';
}

function showError(message) {
    const error = document.getElementById('error');
    const errorMessage = document.getElementById('errorMessage');
    
    errorMessage.textContent = message;
    error.style.display = 'block';
    error.style.opacity = '0';
    error.style.transform = 'translateY(20px)';
    
    setTimeout(() => {
        error.style.transition = 'all 0.3s ease';
        error.style.opacity = '1';
        error.style.transform = 'translateY(0)';
    }, 10);
    
    document.getElementById('results').style.display = 'none';
}

function hideResults() {
    const results = document.getElementById('results');
    const error = document.getElementById('error');
    
    if (results.style.display !== 'none') {
        results.style.opacity = '0';
        results.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            results.style.display = 'none';
        }, 300);
    }
    
    if (error.style.display !== 'none') {
        error.style.opacity = '0';
        error.style.transform = 'translateY(-20px)';
        setTimeout(() => {
            error.style.display = 'none';
        }, 300);
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'info'} hippo-notification`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'error' ? 'exclamation-triangle' : type === 'success' ? 'check-circle' : 'info-circle'}"></i>
        ${message}
    `;
    
    // Style the notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        z-index: 9999;
        min-width: 300px;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
        box-shadow: var(--hippo-shadow-lg);
        border: none;
        border-radius: var(--hippo-border-radius-sm);
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Animate in
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 10);
    
    // Auto remove after 4 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 4000);
}