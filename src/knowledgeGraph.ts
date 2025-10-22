/**
 * Knowledge Graph System
 * Maintains project-level graph linking APIs, inputs, bugs, tests, and coverage
 * Enables intelligent regression planning and blind spot detection
 */

import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { CodeAnalysis } from './codeAnalyzer';

export interface GraphNode {
  id: string;
  type: 'api' | 'method' | 'class' | 'test' | 'bug' | 'input' | 'coverage' | 'vulnerability';
  name: string;
  filePath: string;
  metadata: {
    language?: string;
    complexity?: number;
    lastModified?: Date;
    testCoverage?: number;
    riskScore?: number;
    [key: string]: any;
  };
}

export interface GraphEdge {
  id: string;
  source: string; // node id
  target: string; // node id
  type: 'tests' | 'covers' | 'depends_on' | 'fixes' | 'validates' | 'calls' | 'implements' | 'exposes';
  weight: number; // importance/strength
  metadata: {
    createdAt: Date;
    lastUsed?: Date;
    [key: string]: any;
  };
}

export interface BlindSpot {
  nodeId: string;
  nodeName: string;
  filePath: string;
  reason: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  suggestedTests: string[];
  relatedBugs: string[];
}

export interface RegressionPlan {
  changedFiles: string[];
  affectedNodes: GraphNode[];
  blindSpots: BlindSpot[];
  recommendedTests: TestRecommendation[];
  estimatedCoverage: number;
}

export interface TestRecommendation {
  targetNode: string;
  testType: 'unit' | 'integration' | 'security' | 'performance' | 'regression';
  priority: number;
  reasoning: string;
  suggestedInputs: any[];
}

export class KnowledgeGraphService {
  private nodes: Map<string, GraphNode> = new Map();
  private edges: Map<string, GraphEdge> = new Map();
  private graphPath: string;
  private context: vscode.ExtensionContext;

  constructor(context: vscode.ExtensionContext) {
    this.context = context;
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      throw new Error('No workspace folder found');
    }
    this.graphPath = path.join(workspaceFolder.uri.fsPath, '.smarttestgen', 'knowledge-graph.json');
    this.loadGraph();
  }

  /**
   * Load graph from disk
   */
  private loadGraph(): void {
    try {
      if (fs.existsSync(this.graphPath)) {
        const data = JSON.parse(fs.readFileSync(this.graphPath, 'utf-8'));
        this.nodes = new Map(data.nodes.map((n: GraphNode) => [n.id, n]));
        this.edges = new Map(data.edges.map((e: GraphEdge) => [e.id, e]));
        console.log(`Loaded knowledge graph: ${this.nodes.size} nodes, ${this.edges.size} edges`);
      }
    } catch (error) {
      console.error('Failed to load knowledge graph:', error);
    }
  }

  /**
   * Save graph to disk
   */
  private saveGraph(): void {
    try {
      const dir = path.dirname(this.graphPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      const data = {
        nodes: Array.from(this.nodes.values()),
        edges: Array.from(this.edges.values()),
        lastUpdated: new Date().toISOString(),
      };

      fs.writeFileSync(this.graphPath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Failed to save knowledge graph:', error);
    }
  }

  /**
   * Record a node in the graph
   */
  recordNode(node: GraphNode): void {
    node.metadata.lastModified = new Date();
    this.nodes.set(node.id, node);
    this.saveGraph();
  }

  /**
   * Record an edge in the graph
   */
  recordEdge(edge: GraphEdge): void {
    edge.metadata.createdAt = edge.metadata.createdAt || new Date();
    edge.metadata.lastUsed = new Date();
    this.edges.set(edge.id, edge);
    this.saveGraph();
  }

  /**
   * Extract nodes from code analysis
   */
  extractNodesFromAnalysis(filePath: string, analysis: CodeAnalysis): void {
    const fileId = this.generateId(filePath);

    // Extract method nodes
    const methodMatches = analysis.complexity.numberOfMethods;
    for (let i = 0; i < methodMatches; i++) {
      const methodId = `${fileId}_method_${i}`;
      this.recordNode({
        id: methodId,
        type: 'method',
        name: `Method_${i}`,
        filePath,
        metadata: {
          language: analysis.language,
          complexity: analysis.complexity.cyclomaticComplexity,
          riskScore: this.calculateRiskScore(analysis),
        },
      });
    }

    // Extract API nodes from patterns
    analysis.patterns.forEach((pattern, idx) => {
      const apiId = `${fileId}_api_${pattern.type}_${idx}`;
      this.recordNode({
        id: apiId,
        type: 'api',
        name: `${pattern.type}_API`,
        filePath,
        metadata: {
          pattern: pattern.type,
          confidence: pattern.confidence,
          testApproach: pattern.testApproach,
        },
      });
    });

    // Extract vulnerability nodes
    analysis.securityConcerns.forEach((concern, idx) => {
      const vulnId = `${fileId}_vuln_${idx}`;
      this.recordNode({
        id: vulnId,
        type: 'vulnerability',
        name: concern.type,
        filePath,
        metadata: {
          severity: concern.severity,
          line: concern.line,
          description: concern.description,
          testApproach: concern.testApproach,
        },
      });
    });
  }

  /**
   * Record test generation
   */
  recordTestGeneration(sourceFile: string, testFile: string, testCount: number): void {
    const sourceId = this.generateId(sourceFile);
    const testId = this.generateId(testFile);

    // Create test node
    this.recordNode({
      id: testId,
      type: 'test',
      name: path.basename(testFile),
      filePath: testFile,
      metadata: {
        testCount,
        generatedAt: new Date(),
      },
    });

    // Link test to source
    this.recordEdge({
      id: `${testId}_tests_${sourceId}`,
      source: testId,
      target: sourceId,
      type: 'tests',
      weight: 1.0,
      metadata: {
        createdAt: new Date(),
      },
    });
  }

  /**
   * Record coverage data
   */
  recordCoverage(filePath: string, coverageData: any): void {
    const fileId = this.generateId(filePath);
    const coverageId = `${fileId}_coverage`;

    this.recordNode({
      id: coverageId,
      type: 'coverage',
      name: `Coverage_${path.basename(filePath)}`,
      filePath,
      metadata: {
        lineCoverage: coverageData.lineCoverage,
        branchCoverage: coverageData.branchCoverage,
        functionCoverage: coverageData.functionCoverage,
        uncoveredLines: coverageData.uncoveredLines,
        timestamp: new Date(),
      },
    });

    // Link coverage to file
    this.recordEdge({
      id: `${coverageId}_covers_${fileId}`,
      source: coverageId,
      target: fileId,
      type: 'covers',
      weight: coverageData.lineCoverage / 100,
      metadata: {
        createdAt: new Date(),
      },
    });
  }

  /**
   * Record bug from commit or issue tracker
   */
  recordBug(bugId: string, affectedFiles: string[], severity: string, description: string): void {
    const bugNodeId = `bug_${bugId}`;

    this.recordNode({
      id: bugNodeId,
      type: 'bug',
      name: `Bug_${bugId}`,
      filePath: affectedFiles[0] || '',
      metadata: {
        severity,
        description,
        affectedFiles,
        reportedAt: new Date(),
      },
    });

    // Link bug to affected files
    affectedFiles.forEach(file => {
      const fileId = this.generateId(file);
      this.recordEdge({
        id: `${bugNodeId}_affects_${fileId}`,
        source: bugNodeId,
        target: fileId,
        type: 'fixes',
        weight: severity === 'critical' ? 1.0 : severity === 'high' ? 0.8 : 0.5,
        metadata: {
          createdAt: new Date(),
        },
      });
    });
  }

  /**
   * Identify coverage blind spots
   */
  identifyBlindSpots(): BlindSpot[] {
    const blindSpots: BlindSpot[] = [];

    for (const [nodeId, node] of this.nodes) {
      // Skip test and coverage nodes
      if (node.type === 'test' || node.type === 'coverage') {
        continue;
      }

      // Check if node has test coverage
      const hasTests = this.hasIncomingEdgeOfType(nodeId, 'tests');
      const hasCoverage = this.hasIncomingEdgeOfType(nodeId, 'covers');
      const coveragePercent = this.getCoveragePercent(nodeId);

      // Find related bugs
      const relatedBugs = this.getRelatedBugs(nodeId);

      let reason = '';
      let severity: 'critical' | 'high' | 'medium' | 'low' = 'low';
      const suggestedTests: string[] = [];

      // Critical: Has bugs but no tests
      if (relatedBugs.length > 0 && !hasTests) {
        reason = `Has ${relatedBugs.length} related bug(s) but no test coverage`;
        severity = 'critical';
        suggestedTests.push('Regression tests for known bugs');
        suggestedTests.push('Edge case tests');
      }
      // High: Vulnerability without tests
      else if (node.type === 'vulnerability' && !hasTests) {
        reason = `Security vulnerability (${node.metadata.severity}) without test coverage`;
        severity = 'high';
        suggestedTests.push('Security penetration tests');
        suggestedTests.push('Input validation tests');
      }
      // High: Complex code with low coverage
      else if (node.metadata.complexity && node.metadata.complexity > 10 && coveragePercent < 70) {
        reason = `High complexity (${node.metadata.complexity}) with low coverage (${coveragePercent}%)`;
        severity = 'high';
        suggestedTests.push('Branch coverage tests');
        suggestedTests.push('Boundary value tests');
      }
      // Medium: API without tests
      else if (node.type === 'api' && !hasTests) {
        reason = `Public API without test coverage`;
        severity = 'medium';
        suggestedTests.push('Contract tests');
        suggestedTests.push('Integration tests');
      }
      // Low: Method with partial coverage
      else if (hasCoverage && coveragePercent < 90 && coveragePercent > 0) {
        reason = `Partial coverage (${coveragePercent}%)`;
        severity = 'low';
        suggestedTests.push('Additional edge case tests');
      }

      if (reason) {
        blindSpots.push({
          nodeId,
          nodeName: node.name,
          filePath: node.filePath,
          reason,
          severity,
          suggestedTests,
          relatedBugs,
        });
      }
    }

    // Sort by severity
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
    blindSpots.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);

    return blindSpots;
  }

  /**
   * Generate regression plan for changed files
   */
  generateRegressionPlan(changedFiles: string[]): RegressionPlan {
    const affectedNodes: GraphNode[] = [];
    const blindSpots: BlindSpot[] = [];
    const recommendations: TestRecommendation[] = [];

    // Find all nodes affected by changes
    changedFiles.forEach(file => {
      const fileId = this.generateId(file);
      
      // Direct nodes in changed file
      for (const [nodeId, node] of this.nodes) {
        if (node.filePath === file) {
          affectedNodes.push(node);
        }
      }

      // Nodes that depend on changed file
      for (const edge of this.edges.values()) {
        if (edge.target === fileId && edge.type === 'depends_on') {
          const dependentNode = this.nodes.get(edge.source);
          if (dependentNode && !affectedNodes.includes(dependentNode)) {
            affectedNodes.push(dependentNode);
          }
        }
      }
    });

    // Check each affected node for blind spots
    affectedNodes.forEach(node => {
      const hasTests = this.hasIncomingEdgeOfType(node.id, 'tests');
      const coveragePercent = this.getCoveragePercent(node.id);
      const relatedBugs = this.getRelatedBugs(node.id);

      // Generate recommendations
      if (!hasTests || coveragePercent < 80) {
        const priority = relatedBugs.length > 0 ? 10 : 
                        node.type === 'vulnerability' ? 9 :
                        (node.metadata.complexity || 0) > 10 ? 8 :
                        node.type === 'api' ? 7 : 5;

        recommendations.push({
          targetNode: node.id,
          testType: relatedBugs.length > 0 ? 'regression' :
                   node.type === 'vulnerability' ? 'security' :
                   node.type === 'api' ? 'integration' : 'unit',
          priority,
          reasoning: relatedBugs.length > 0 
            ? `Regression test needed due to ${relatedBugs.length} related bug(s)`
            : !hasTests 
            ? 'No test coverage exists'
            : `Coverage is only ${coveragePercent}%`,
          suggestedInputs: this.generateSuggestedInputs(node),
        });

        blindSpots.push({
          nodeId: node.id,
          nodeName: node.name,
          filePath: node.filePath,
          reason: `Changed file requires test updates`,
          severity: relatedBugs.length > 0 ? 'critical' : 'high',
          suggestedTests: this.getSuggestedTestTypes(node),
          relatedBugs,
        });
      }
    });

    // Sort recommendations by priority
    recommendations.sort((a, b) => b.priority - a.priority);

    // Estimate coverage improvement
    const currentCoverage = this.calculateAverageCoverage(affectedNodes);
    const estimatedCoverage = Math.min(95, currentCoverage + (recommendations.length * 10));

    return {
      changedFiles,
      affectedNodes,
      blindSpots,
      recommendedTests: recommendations,
      estimatedCoverage,
    };
  }

  /**
   * Query graph for insights
   */
  query(filters: {
    nodeType?: string;
    minRiskScore?: number;
    hasTests?: boolean;
    hasBugs?: boolean;
  }): GraphNode[] {
    const results: GraphNode[] = [];

    for (const node of this.nodes.values()) {
      let matches = true;

      if (filters.nodeType && node.type !== filters.nodeType) {
        matches = false;
      }

      if (filters.minRiskScore && (node.metadata.riskScore || 0) < filters.minRiskScore) {
        matches = false;
      }

      if (filters.hasTests !== undefined) {
        const hasTests = this.hasIncomingEdgeOfType(node.id, 'tests');
        if (hasTests !== filters.hasTests) {
          matches = false;
        }
      }

      if (filters.hasBugs !== undefined) {
        const hasBugs = this.getRelatedBugs(node.id).length > 0;
        if (hasBugs !== filters.hasBugs) {
          matches = false;
        }
      }

      if (matches) {
        results.push(node);
      }
    }

    return results;
  }

  /**
   * Get graph statistics
   */
  getStatistics() {
    const stats = {
      totalNodes: this.nodes.size,
      totalEdges: this.edges.size,
      nodeTypes: {} as Record<string, number>,
      edgeTypes: {} as Record<string, number>,
      averageCoverage: 0,
      totalBugs: 0,
      criticalBlindSpots: 0,
    };

    // Count node types
    for (const node of this.nodes.values()) {
      stats.nodeTypes[node.type] = (stats.nodeTypes[node.type] || 0) + 1;
    }

    // Count edge types
    for (const edge of this.edges.values()) {
      stats.edgeTypes[edge.type] = (stats.edgeTypes[edge.type] || 0) + 1;
    }

    // Calculate average coverage
    const coverageNodes = Array.from(this.nodes.values()).filter(n => n.type === 'coverage');
    if (coverageNodes.length > 0) {
      const totalCoverage = coverageNodes.reduce((sum, node) => 
        sum + (node.metadata.lineCoverage || 0), 0);
      stats.averageCoverage = totalCoverage / coverageNodes.length;
    }

    // Count bugs
    stats.totalBugs = Array.from(this.nodes.values()).filter(n => n.type === 'bug').length;

    // Count critical blind spots
    const blindSpots = this.identifyBlindSpots();
    stats.criticalBlindSpots = blindSpots.filter(b => b.severity === 'critical').length;

    return stats;
  }

  /**
   * Export graph for visualization
   */
  exportForVisualization(): { nodes: any[], edges: any[] } {
    return {
      nodes: Array.from(this.nodes.values()).map(node => ({
        id: node.id,
        label: node.name,
        type: node.type,
        color: this.getNodeColor(node),
        size: this.getNodeSize(node),
        metadata: node.metadata,
      })),
      edges: Array.from(this.edges.values()).map(edge => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        label: edge.type,
        width: edge.weight * 3,
      })),
    };
  }

  // Helper methods

  private generateId(filePath: string): string {
    return Buffer.from(filePath).toString('base64').replace(/[^a-zA-Z0-9]/g, '_');
  }

  private calculateRiskScore(analysis: CodeAnalysis): number {
    let score = 0;
    
    // Complexity contributes
    score += Math.min(analysis.complexity.cyclomaticComplexity * 2, 50);
    
    // Security concerns contribute
    score += analysis.securityConcerns.length * 10;
    
    // Code smells contribute
    score += analysis.codeSmells.filter(s => s.severity === 'high').length * 5;
    
    return Math.min(score, 100);
  }

  private hasIncomingEdgeOfType(nodeId: string, edgeType: string): boolean {
    for (const edge of this.edges.values()) {
      if (edge.target === nodeId && edge.type === edgeType) {
        return true;
      }
    }
    return false;
  }

  private getCoveragePercent(nodeId: string): number {
    // Find coverage node linked to this node
    for (const edge of this.edges.values()) {
      if (edge.target === nodeId && edge.type === 'covers') {
        const coverageNode = this.nodes.get(edge.source);
        if (coverageNode) {
          return coverageNode.metadata.lineCoverage || 0;
        }
      }
    }
    return 0;
  }

  private getRelatedBugs(nodeId: string): string[] {
    const bugs: string[] = [];
    for (const edge of this.edges.values()) {
      if (edge.target === nodeId && edge.type === 'fixes') {
        const bugNode = this.nodes.get(edge.source);
        if (bugNode && bugNode.type === 'bug') {
          bugs.push(bugNode.name);
        }
      }
    }
    return bugs;
  }

  private generateSuggestedInputs(node: GraphNode): any[] {
    const inputs = [];
    
    if (node.type === 'api' || node.type === 'method') {
      inputs.push({ type: 'valid', value: 'standard input' });
      inputs.push({ type: 'null', value: null });
      inputs.push({ type: 'empty', value: '' });
      inputs.push({ type: 'invalid', value: 'invalid input' });
    }
    
    return inputs;
  }

  private getSuggestedTestTypes(node: GraphNode): string[] {
    const tests = [];
    
    if (node.type === 'api') {
      tests.push('Contract tests', 'Integration tests', 'Performance tests');
    } else if (node.type === 'vulnerability') {
      tests.push('Security tests', 'Penetration tests');
    } else if (node.metadata.complexity && node.metadata.complexity > 10) {
      tests.push('Branch coverage tests', 'Edge case tests');
    } else {
      tests.push('Unit tests', 'Edge case tests');
    }
    
    return tests;
  }

  private calculateAverageCoverage(nodes: GraphNode[]): number {
    if (nodes.length === 0) return 0;
    
    const total = nodes.reduce((sum, node) => {
      return sum + this.getCoveragePercent(node.id);
    }, 0);
    
    return total / nodes.length;
  }

  private getNodeColor(node: GraphNode): string {
    const colors: Record<string, string> = {
      'api': '#4CAF50',
      'method': '#2196F3',
      'class': '#9C27B0',
      'test': '#FF9800',
      'bug': '#F44336',
      'vulnerability': '#E91E63',
      'coverage': '#00BCD4',
    };
    return colors[node.type] || '#757575';
  }

  private getNodeSize(node: GraphNode): number {
    const baseSize = 10;
    const riskScore = node.metadata.riskScore || 0;
    return baseSize + (riskScore / 10);
  }
}
