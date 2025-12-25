/**
 * Graph Manager - Handles all graph generation and visualization
 * Manages D3.js and Chart.js visualizations for schema data
 */

import { EventManager } from './events.js';

export class GraphManager {
    constructor() {
        this.eventManager = null;
        this.currentSchema = null;
        this.currentGraphType = null;
        this.currentGraphData = null;
        this.graphInstances = new Map();
        this.isInitialized = false;
    }

    async init() {
        if (this.isInitialized) return;
        
        this.eventManager = window.hippoApp.eventManager;
        this.setupEventListeners();
        this.setupGraphButtons();
        
        this.isInitialized = true;
        console.log('GraphManager initialized');
    }

    setupEventListeners() {
        this.eventManager.on('schema:loaded', this.setCurrentSchema.bind(this));
        this.eventManager.on('graph:generate', this.handleGenerateGraph.bind(this));
        this.eventManager.on('graph:export', this.handleExportGraph.bind(this));
        this.eventManager.on('graph:fullscreen', this.handleFullscreenGraph.bind(this));
    }

    setupGraphButtons() {
        const buttons = [
            { id: 'generateTreeGraph', type: 'tree', handler: this.generateTreeGraph.bind(this) },
            { id: 'generateNetworkGraph', type: 'network', handler: this.generateNetworkGraph.bind(this) },
            { id: 'generateStatsChart', type: 'stats', handler: this.generateStatsChart.bind(this) },
            { id: 'generateFlowChart', type: 'flow', handler: this.generateFlowChart.bind(this) }
        ];

        buttons.forEach(({ id, type, handler }) => {
            const button = document.getElementById(id);
            if (button) {
                button.addEventListener('click', () => {
                    if (!this.currentSchema) {
                        this.eventManager.emit('notification:show', {
                            message: 'No schema loaded',
                            type: 'error'
                        });
                        return;
                    }
                    
                    this.currentGraphType = type;
                    handler();
                    this.updateGraphButtons(type);
                });
            }
        });

        // Export and fullscreen buttons
        const exportBtn = document.getElementById('exportGraph');
        const fullscreenBtn = document.getElementById('fullscreenGraph');
        
        if (exportBtn) {
            exportBtn.addEventListener('click', () => {
                if (!this.currentGraphType) {
                    this.eventManager.emit('notification:show', {
                        message: 'No graph to export',
                        type: 'error'
                    });
                    return;
                }
                this.handleExportGraph(this.currentGraphType);
            });
        }
        
        if (fullscreenBtn) {
            fullscreenBtn.addEventListener('click', () => {
                if (!this.currentGraphType) {
                    this.eventManager.emit('notification:show', {
                        message: 'No graph to display',
                        type: 'error'
                    });
                    return;
                }
                this.handleFullscreenGraph(this.currentGraphType);
            });
        }
    }

    setCurrentSchema(schemaData) {
        this.currentSchema = schemaData;
    }

    handleGenerateGraph(graphType) {
        this.currentGraphType = graphType;
        
        switch (graphType) {
            case 'tree':
                this.generateTreeGraph();
                break;
            case 'network':
                this.generateNetworkGraph();
                break;
            case 'stats':
                this.generateStatsChart();
                break;
            case 'flow':
                this.generateFlowChart();
                break;
        }
        
        this.updateGraphButtons(graphType);
    }

    handleExportGraph(type) {
        const container = document.getElementById('graphContainer');
        const svg = container.querySelector('svg');
        
        if (!svg) {
            this.eventManager.emit('notification:show', {
                message: 'No graph to export',
                type: 'error'
            });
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
        
        this.eventManager.emit('notification:show', {
            message: `Graph exported as ${type}_graph.svg`,
            type: 'success'
        });
    }

    handleFullscreenGraph(type) {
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
        
        // Copy the current graph to fullscreen
        const container = document.getElementById('fullscreenGraphContainer');
        const originalContainer = document.getElementById('graphContainer');
        const svg = originalContainer.querySelector('svg');
        
        if (svg) {
            const svgClone = svg.cloneNode(true);
            svgClone.setAttribute('width', '100%');
            svgClone.setAttribute('height', '100%');
            container.appendChild(svgClone);
        }
    }

    updateGraphButtons(activeType) {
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
        const exportBtn = document.getElementById('exportGraph');
        const fullscreenBtn = document.getElementById('fullscreenGraph');
        
        if (exportBtn) exportBtn.disabled = false;
        if (fullscreenBtn) fullscreenBtn.disabled = false;
        
        // Show graph info
        const graphInfo = document.getElementById('graphInfo');
        if (graphInfo) {
            graphInfo.style.display = 'block';
        }
    }

    // Graph generation methods
    generateTreeGraph() {
        const container = document.getElementById('graphContainer');
        container.innerHTML = '';
        
        if (!this.currentSchema?.data?.schema) {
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
        const treeData = this.parseSchemaToTree(this.currentSchema.data.schema);
        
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
            .attr('r', d => this.getNodeRadius(d.data.type))
            .attr('fill', d => this.getNodeColor(d.data.type))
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
        this.updateGraphInfo('Tree Graph', root.descendants().length, root.links().length, this.getMaxDepth(root));
    }

    generateNetworkGraph() {
        const container = document.getElementById('graphContainer');
        container.innerHTML = '';
        
        if (!this.currentSchema?.data?.schema) {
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
        const networkData = this.parseSchemaToNetwork(this.currentSchema.data.schema);
        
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
                .on('start', this.dragstarted.bind(this))
                .on('drag', this.dragged.bind(this))
                .on('end', this.dragended.bind(this)))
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
            .attr('r', d => this.getNodeRadius(d.type))
            .attr('fill', d => this.getNodeColor(d.type))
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
        
        // Store simulation for drag handlers
        this.currentSimulation = simulation;
        
        // Update graph info
        this.updateGraphInfo('Network Graph', networkData.nodes.length, networkData.links.length, 0);
    }

    generateStatsChart() {
        const container = document.getElementById('graphContainer');
        container.innerHTML = '';
        
        if (!this.currentSchema?.data?.schema) {
            container.innerHTML = '<div class="text-center text-muted p-5">No schema data available</div>';
            return;
        }
        
        // Create canvas for Chart.js
        const canvas = document.createElement('canvas');
        canvas.width = container.offsetWidth;
        canvas.height = 300;
        container.appendChild(canvas);
        
        // Analyze schema statistics
        const stats = this.analyzeSchemaStats(this.currentSchema.data.schema);
        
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
        
        // Store chart instance
        this.graphInstances.set('stats', chart);
        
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
        this.updateGraphInfo('Statistics Chart', stats.totalFields, 0, stats.maxDepth);
    }

    generateFlowChart() {
        const container = document.getElementById('graphContainer');
        container.innerHTML = '';
        
        if (!this.currentSchema?.data?.schema) {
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
        const flowData = this.parseSchemaToFlow(this.currentSchema.data.schema);
        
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
            .attr('fill', d => this.getNodeColor(d.type))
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
        this.updateGraphInfo('Flow Chart', nodes.length, links.length, 0);
    }

    // Drag handlers for network graph
    dragstarted(event, d) {
        if (!event.active) this.currentSimulation.alphaTarget(0.3).restart();
        d.fx = d.x;
        d.fy = d.y;
    }

    dragged(event, d) {
        d.fx = event.x;
        d.fy = event.y;
    }

    dragended(event, d) {
        if (!event.active) this.currentSimulation.alphaTarget(0);
        d.fx = null;
        d.fy = null;
    }

    // Helper methods
    parseSchemaToTree(schema, name = 'root', depth = 0) {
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
                    children: schema.items ? [this.parseSchemaToTree(schema.items, 'items', depth + 1)] : []
                };
            }
            
            const children = [];
            Object.entries(schema).forEach(([key, value]) => {
                children.push(this.parseSchemaToTree(value, key, depth + 1));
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

    parseSchemaToNetwork(schema) {
        const nodes = [];
        const links = [];
        const nodeMap = new Map();
        let nodeId = 0;
        
        const processSchema = (obj, name = 'root', parentId = null) => {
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
        };
        
        processSchema(schema);
        
        // Count connections
        links.forEach(link => {
            nodes[link.source].connections++;
            nodes[link.target].connections++;
        });
        
        return { nodes, links };
    }

    parseSchemaToFlow(schema) {
        const nodes = [];
        const links = [];
        let nodeId = 0;
        
        const processSchema = (obj, name = 'root', parentId = null) => {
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
        };
        
        processSchema(schema);
        
        return { nodes, links };
    }

    analyzeSchemaStats(schema) {
        const stats = {
            totalFields: 0,
            nestedObjects: 0,
            arrays: 0,
            maxDepth: 0,
            typeDistribution: {}
        };
        
        const analyze = (obj, depth = 0) => {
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
        };
        
        analyze(schema);
        return stats;
    }

    getNodeRadius(type) {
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

    getNodeColor(type) {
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

    getMaxDepth(root) {
        let maxDepth = 0;
        root.each(d => {
            maxDepth = Math.max(maxDepth, d.depth);
        });
        return maxDepth;
    }

    updateGraphInfo(type, nodes, edges, depth) {
        this.eventManager.emit('graph:generated', {
            type,
            nodes,
            edges,
            depth,
            complexity: this.getComplexityLevel(nodes, edges),
            size: this.getSizeLevel(nodes)
        });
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
}
