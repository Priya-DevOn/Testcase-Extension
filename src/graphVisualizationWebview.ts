/**
 * Graph Visualization Webview
 * Interactive visualization of the knowledge graph
 */

import * as vscode from 'vscode';
import { KnowledgeGraphService } from './knowledgeGraph';

export class GraphVisualizationWebview {
  private panel: vscode.WebviewPanel | undefined;
  private graphService: KnowledgeGraphService;

  constructor(private context: vscode.ExtensionContext, graphService: KnowledgeGraphService) {
    this.graphService = graphService;
  }

  show(): void {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
      this.updateContent();
      return;
    }

    this.panel = vscode.window.createWebviewPanel(
      'knowledgeGraphVisualization',
      'Knowledge Graph Visualization',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      }
    );

    this.panel.onDidDispose(() => {
      this.panel = undefined;
    });

    this.updateContent();
  }

  private updateContent(): void {
    if (!this.panel) return;

    const graphData = this.graphService.exportForVisualization();
    const stats = this.graphService.getStatistics();
    const blindSpots = this.graphService.identifyBlindSpots();

    this.panel.webview.html = this.getHtmlContent(graphData, stats, blindSpots);
  }

  private getHtmlContent(graphData: any, stats: any, blindSpots: any[]): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Knowledge Graph Visualization</title>
  <script src="https://d3js.org/d3.v7.min.js"></script>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      margin: 0;
      padding: 20px;
      background: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
    }

    .container {
      display: grid;
      grid-template-columns: 250px 1fr;
      gap: 20px;
      height: 100vh;
    }

    .sidebar {
      background: var(--vscode-sideBar-background);
      border-radius: 8px;
      padding: 20px;
      overflow-y: auto;
    }

    .main-content {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 15px;
    }

    .stat-card {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 8px;
      padding: 15px;
      text-align: center;
    }

    .stat-value {
      font-size: 32px;
      font-weight: bold;
      color: var(--vscode-textLink-foreground);
    }

    .stat-label {
      font-size: 12px;
      text-transform: uppercase;
      color: var(--vscode-descriptionForeground);
      margin-top: 5px;
    }

    .graph-container {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 8px;
      height: 600px;
      position: relative;
      overflow: hidden;
    }

    .blind-spots {
      background: var(--vscode-editor-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 8px;
      padding: 20px;
      max-height: 400px;
      overflow-y: auto;
    }

    .blind-spot-item {
      border-left: 4px solid;
      padding: 12px;
      margin-bottom: 12px;
      background: var(--vscode-input-background);
      border-radius: 4px;
    }

    .blind-spot-item.critical {
      border-left-color: #f44336;
    }

    .blind-spot-item.high {
      border-left-color: #ff9800;
    }

    .blind-spot-item.medium {
      border-left-color: #ffc107;
    }

    .blind-spot-item.low {
      border-left-color: #2196f3;
    }

    .blind-spot-name {
      font-weight: bold;
      margin-bottom: 5px;
    }

    .blind-spot-reason {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 8px;
    }

    .suggested-tests {
      font-size: 11px;
      color: var(--vscode-textLink-foreground);
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
      margin-bottom: 20px;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 12px;
    }

    .legend-color {
      width: 20px;
      height: 20px;
      border-radius: 50%;
    }

    h2 {
      margin-top: 0;
      margin-bottom: 15px;
      font-size: 18px;
    }

    .filter-group {
      margin-bottom: 20px;
    }

    .filter-group label {
      display: block;
      font-size: 12px;
      margin-bottom: 5px;
      color: var(--vscode-descriptionForeground);
    }

    .filter-group select {
      width: 100%;
      padding: 8px;
      background: var(--vscode-input-background);
      color: var(--vscode-input-foreground);
      border: 1px solid var(--vscode-input-border);
      border-radius: 4px;
    }

    #svg-graph {
      width: 100%;
      height: 100%;
    }

    .node {
      cursor: pointer;
      stroke: var(--vscode-editor-foreground);
      stroke-width: 1.5px;
    }

    .node:hover {
      stroke-width: 3px;
    }

    .link {
      stroke: var(--vscode-panel-border);
      stroke-opacity: 0.6;
      stroke-width: 1px;
      fill: none;
    }

    .node-label {
      font-size: 10px;
      fill: var(--vscode-editor-foreground);
      pointer-events: none;
    }

    .tooltip {
      position: absolute;
      background: var(--vscode-editorWidget-background);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 4px;
      padding: 10px;
      font-size: 12px;
      pointer-events: none;
      display: none;
      z-index: 1000;
    }

    .controls {
      position: absolute;
      top: 10px;
      right: 10px;
      display: flex;
      gap: 10px;
    }

    .controls button {
      padding: 8px 12px;
      background: var(--vscode-button-background);
      color: var(--vscode-button-foreground);
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 12px;
    }

    .controls button:hover {
      background: var(--vscode-button-hoverBackground);
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="sidebar">
      <h2>🔍 Filters</h2>
      
      <div class="filter-group">
        <label>Node Type</label>
        <select id="filter-type" onchange="filterGraph()">
          <option value="all">All Types</option>
          <option value="api">APIs</option>
          <option value="method">Methods</option>
          <option value="test">Tests</option>
          <option value="bug">Bugs</option>
          <option value="vulnerability">Vulnerabilities</option>
          <option value="coverage">Coverage</option>
        </select>
      </div>

      <div class="filter-group">
        <label>Test Coverage</label>
        <select id="filter-coverage" onchange="filterGraph()">
          <option value="all">All</option>
          <option value="tested">Has Tests</option>
          <option value="untested">No Tests</option>
        </select>
      </div>

      <div class="filter-group">
        <label>Risk Level</label>
        <select id="filter-risk" onchange="filterGraph()">
          <option value="all">All Risk Levels</option>
          <option value="high">High Risk (>70)</option>
          <option value="medium">Medium Risk (30-70)</option>
          <option value="low">Low Risk (<30)</option>
        </select>
      </div>

      <h2>📊 Statistics</h2>
      <div class="stat-card">
        <div class="stat-value">${stats.totalNodes}</div>
        <div class="stat-label">Total Nodes</div>
      </div>
      <div class="stat-card" style="margin-top: 10px;">
        <div class="stat-value">${stats.totalEdges}</div>
        <div class="stat-label">Total Edges</div>
      </div>
      <div class="stat-card" style="margin-top: 10px;">
        <div class="stat-value">${stats.averageCoverage.toFixed(1)}%</div>
        <div class="stat-label">Avg Coverage</div>
      </div>
      <div class="stat-card" style="margin-top: 10px;">
        <div class="stat-value">${stats.criticalBlindSpots}</div>
        <div class="stat-label">Critical Issues</div>
      </div>
    </div>

    <div class="main-content">
      <div class="stats-grid">
        ${Object.entries(stats.nodeTypes).map(([type, count]) => `
          <div class="stat-card">
            <div class="stat-value">${count}</div>
            <div class="stat-label">${type}s</div>
          </div>
        `).join('')}
      </div>

      <div class="graph-container">
        <div class="controls">
          <button onclick="zoomIn()">➕ Zoom In</button>
          <button onclick="zoomOut()">➖ Zoom Out</button>
          <button onclick="resetView()">🔄 Reset</button>
        </div>
        <div class="legend">
          <div class="legend-item">
            <div class="legend-color" style="background: #4CAF50;"></div>
            <span>API</span>
          </div>
          <div class="legend-item">
            <div class="legend-color" style="background: #2196F3;"></div>
            <span>Method</span>
          </div>
          <div class="legend-item">
            <div class="legend-color" style="background: #FF9800;"></div>
            <span>Test</span>
          </div>
          <div class="legend-item">
            <div class="legend-color" style="background: #F44336;"></div>
            <span>Bug</span>
          </div>
          <div class="legend-item">
            <div class="legend-color" style="background: #E91E63;"></div>
            <span>Vulnerability</span>
          </div>
          <div class="legend-item">
            <div class="legend-color" style="background: #00BCD4;"></div>
            <span>Coverage</span>
          </div>
        </div>
        <svg id="svg-graph"></svg>
        <div id="tooltip" class="tooltip"></div>
      </div>

      <div class="blind-spots">
        <h2>⚠️ Blind Spots Detected (${blindSpots.length})</h2>
        ${blindSpots.slice(0, 10).map(spot => `
          <div class="blind-spot-item ${spot.severity}">
            <div class="blind-spot-name">${spot.nodeName}</div>
            <div class="blind-spot-reason">${spot.reason}</div>
            <div class="suggested-tests">
              💡 Suggested: ${spot.suggestedTests.join(', ')}
            </div>
          </div>
        `).join('')}
        ${blindSpots.length > 10 ? `<p style="text-align: center; color: var(--vscode-descriptionForeground);">... and ${blindSpots.length - 10} more</p>` : ''}
      </div>
    </div>
  </div>

  <script>
    const graphData = ${JSON.stringify(graphData)};
    let filteredData = JSON.parse(JSON.stringify(graphData));
    let transform = d3.zoomIdentity;

    function filterGraph() {
      const typeFilter = document.getElementById('filter-type').value;
      const coverageFilter = document.getElementById('filter-coverage').value;
      const riskFilter = document.getElementById('filter-risk').value;

      filteredData.nodes = graphData.nodes.filter(node => {
        if (typeFilter !== 'all' && node.type !== typeFilter) return false;
        
        if (coverageFilter === 'tested') {
          const hasTest = graphData.edges.some(e => e.target === node.id && e.label === 'tests');
          if (!hasTest) return false;
        } else if (coverageFilter === 'untested') {
          const hasTest = graphData.edges.some(e => e.target === node.id && e.label === 'tests');
          if (hasTest) return false;
        }

        if (riskFilter !== 'all') {
          const risk = node.metadata.riskScore || 0;
          if (riskFilter === 'high' && risk <= 70) return false;
          if (riskFilter === 'medium' && (risk < 30 || risk > 70)) return false;
          if (riskFilter === 'low' && risk >= 30) return false;
        }

        return true;
      });

      const nodeIds = new Set(filteredData.nodes.map(n => n.id));
      filteredData.edges = graphData.edges.filter(e => 
        nodeIds.has(e.source) && nodeIds.has(e.target)
      );

      renderGraph();
    }

    function zoomIn() {
      const svg = d3.select('#svg-graph');
      svg.transition().duration(300).call(zoom.scaleBy, 1.3);
    }

    function zoomOut() {
      const svg = d3.select('#svg-graph');
      svg.transition().duration(300).call(zoom.scaleBy, 0.7);
    }

    function resetView() {
      const svg = d3.select('#svg-graph');
      svg.transition().duration(500).call(zoom.transform, d3.zoomIdentity);
    }

    const zoom = d3.zoom()
      .scaleExtent([0.1, 4])
      .on('zoom', (event) => {
        transform = event.transform;
        d3.select('#svg-graph g').attr('transform', transform);
      });

    function renderGraph() {
      const container = document.querySelector('.graph-container');
      const width = container.clientWidth;
      const height = container.clientHeight;

      d3.select('#svg-graph').selectAll('*').remove();

      const svg = d3.select('#svg-graph')
        .attr('viewBox', [0, 0, width, height])
        .call(zoom);

      const g = svg.append('g');

      const simulation = d3.forceSimulation(filteredData.nodes)
        .force('link', d3.forceLink(filteredData.edges).id(d => d.id).distance(100))
        .force('charge', d3.forceManyBody().strength(-300))
        .force('center', d3.forceCenter(width / 2, height / 2))
        .force('collision', d3.forceCollide().radius(30));

      const link = g.append('g')
        .selectAll('line')
        .data(filteredData.edges)
        .enter()
        .append('line')
        .attr('class', 'link')
        .attr('stroke-width', d => d.width || 1);

      const node = g.append('g')
        .selectAll('circle')
        .data(filteredData.nodes)
        .enter()
        .append('circle')
        .attr('class', 'node')
        .attr('r', d => d.size || 10)
        .attr('fill', d => d.color)
        .call(d3.drag()
          .on('start', dragstarted)
          .on('drag', dragged)
          .on('end', dragended))
        .on('mouseover', showTooltip)
        .on('mouseout', hideTooltip);

      const label = g.append('g')
        .selectAll('text')
        .data(filteredData.nodes)
        .enter()
        .append('text')
        .attr('class', 'node-label')
        .attr('dy', -15)
        .attr('text-anchor', 'middle')
        .text(d => d.label);

      simulation.on('tick', () => {
        link
          .attr('x1', d => d.source.x)
          .attr('y1', d => d.source.y)
          .attr('x2', d => d.target.x)
          .attr('y2', d => d.target.y);

        node
          .attr('cx', d => d.x)
          .attr('cy', d => d.y);

        label
          .attr('x', d => d.x)
          .attr('y', d => d.y);
      });

      function dragstarted(event) {
        if (!event.active) simulation.alphaTarget(0.3).restart();
        event.subject.fx = event.subject.x;
        event.subject.fy = event.subject.y;
      }

      function dragged(event) {
        event.subject.fx = event.x;
        event.subject.fy = event.y;
      }

      function dragended(event) {
        if (!event.active) simulation.alphaTarget(0);
        event.subject.fx = null;
        event.subject.fy = null;
      }

      function showTooltip(event, d) {
        const tooltip = document.getElementById('tooltip');
        tooltip.style.display = 'block';
        tooltip.style.left = event.pageX + 10 + 'px';
        tooltip.style.top = event.pageY + 10 + 'px';
        tooltip.innerHTML = \`
          <strong>\${d.label}</strong><br>
          Type: \${d.type}<br>
          Risk: \${d.metadata.riskScore || 'N/A'}<br>
          Coverage: \${d.metadata.testCoverage || d.metadata.lineCoverage || 'N/A'}%
        \`;
      }

      function hideTooltip() {
        document.getElementById('tooltip').style.display = 'none';
      }
    }

    renderGraph();
  </script>
</body>
</html>`;
  }
}
