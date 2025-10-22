/**
 * Dashboard Webview
 * Displays quality metrics in a SonarQube-like dashboard
 */

import * as vscode from 'vscode';
import * as path from 'path';
import { ConfigurationManager } from './configurationManager';
import { QualityMetrics, CoverageData, TestResult } from './types';

export class DashboardWebview {
  private panel: vscode.WebviewPanel | undefined;
  private context: vscode.ExtensionContext;
  private configManager: ConfigurationManager;

  constructor(context: vscode.ExtensionContext, configManager: ConfigurationManager) {
    this.context = context;
    this.configManager = configManager;
  }

  /**
   * Show the quality dashboard
   */
  async show(data: { coverage?: CoverageData | null; testResults?: TestResult | null }): Promise<void> {
    if (this.panel) {
      this.panel.reveal(vscode.ViewColumn.One);
    } else {
      this.panel = vscode.window.createWebviewPanel(
        'smarttestgenDashboard',
        'SmartTestGen Quality Dashboard',
        vscode.ViewColumn.One,
        {
          enableScripts: true,
          retainContextWhenHidden: true,
        }
      );

      this.panel.onDidDispose(() => {
        this.panel = undefined;
      });
    }

    this.panel.webview.html = this.getHtmlContent(data);
  }

  /**
   * Generate HTML content for the dashboard
   */
  private getHtmlContent(data: { coverage?: CoverageData | null; testResults?: TestResult | null }): string {
    const { coverage, testResults } = data;
    const config = this.configManager.getConfig();
    const threshold = config.coverageThreshold;

    // Determine quality gate status
    const qualityGate = coverage && coverage.lines.percentage >= threshold ? 'PASSED' : 'FAILED';
    const qualityGateColor = qualityGate === 'PASSED' ? '#4caf50' : '#f44336';

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Quality Dashboard</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
      padding: 20px;
      margin: 0;
      background-color: var(--vscode-editor-background);
      color: var(--vscode-editor-foreground);
    }

    .dashboard {
      max-width: 1200px;
      margin: 0 auto;
    }

    .header {
      text-align: center;
      margin-bottom: 40px;
    }

    .header h1 {
      margin: 0 0 10px 0;
      font-size: 28px;
    }

    .quality-gate {
      display: inline-block;
      padding: 12px 24px;
      border-radius: 8px;
      font-size: 18px;
      font-weight: bold;
      background-color: ${qualityGateColor};
      color: white;
      margin-top: 10px;
    }

    .metrics-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
      gap: 20px;
      margin-bottom: 40px;
    }

    .metric-card {
      background-color: var(--vscode-editor-inactiveSelectionBackground);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 8px;
      padding: 20px;
      text-align: center;
    }

    .metric-title {
      font-size: 14px;
      color: var(--vscode-descriptionForeground);
      margin-bottom: 10px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }

    .metric-value {
      font-size: 42px;
      font-weight: bold;
      margin-bottom: 10px;
    }

    .metric-subtitle {
      font-size: 12px;
      color: var(--vscode-descriptionForeground);
    }

    .progress-bar {
      width: 100%;
      height: 8px;
      background-color: var(--vscode-input-background);
      border-radius: 4px;
      overflow: hidden;
      margin-top: 10px;
    }

    .progress-fill {
      height: 100%;
      transition: width 0.3s ease;
    }

    .green { background-color: #4caf50; color: #4caf50; }
    .yellow { background-color: #ffc107; color: #ffc107; }
    .red { background-color: #f44336; color: #f44336; }

    .section {
      background-color: var(--vscode-editor-inactiveSelectionBackground);
      border: 1px solid var(--vscode-panel-border);
      border-radius: 8px;
      padding: 20px;
      margin-bottom: 20px;
    }

    .section h2 {
      margin-top: 0;
      font-size: 20px;
      border-bottom: 2px solid var(--vscode-panel-border);
      padding-bottom: 10px;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 15px;
    }

    th, td {
      text-align: left;
      padding: 12px;
      border-bottom: 1px solid var(--vscode-panel-border);
    }

    th {
      font-weight: bold;
      background-color: var(--vscode-input-background);
    }

    .no-data {
      text-align: center;
      padding: 40px;
      color: var(--vscode-descriptionForeground);
      font-style: italic;
    }

    .icon {
      font-size: 24px;
      margin-bottom: 10px;
    }
  </style>
</head>
<body>
  <div class="dashboard">
    <div class="header">
      <h1>🎯 Quality Dashboard</h1>
      <div class="quality-gate">Quality Gate: ${qualityGate}</div>
    </div>

    ${coverage ? this.renderCoverageMetrics(coverage, threshold) : '<div class="no-data">No coverage data available</div>'}

    ${testResults ? this.renderTestResults(testResults) : '<div class="no-data">No test results available</div>'}

    <div class="section">
      <h2>📊 Recommendations</h2>
      ${this.renderRecommendations(coverage, testResults, threshold)}
    </div>
  </div>
</body>
</html>`;
  }

  /**
   * Render coverage metrics section
   */
  private renderCoverageMetrics(coverage: CoverageData, threshold: number): string {
    const getColorClass = (percentage: number): string => {
      if (percentage >= threshold) return 'green';
      if (percentage >= threshold * 0.7) return 'yellow';
      return 'red';
    };

    return `
    <div class="metrics-grid">
      <div class="metric-card">
        <div class="metric-title">Line Coverage</div>
        <div class="metric-value ${getColorClass(coverage.lines.percentage)}">
          ${coverage.lines.percentage.toFixed(1)}%
        </div>
        <div class="metric-subtitle">${coverage.lines.covered} / ${coverage.lines.total} lines</div>
        <div class="progress-bar">
          <div class="progress-fill ${getColorClass(coverage.lines.percentage)}" 
               style="width: ${coverage.lines.percentage}%"></div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-title">Branch Coverage</div>
        <div class="metric-value ${getColorClass(coverage.branches.percentage)}">
          ${coverage.branches.percentage.toFixed(1)}%
        </div>
        <div class="metric-subtitle">${coverage.branches.covered} / ${coverage.branches.total} branches</div>
        <div class="progress-bar">
          <div class="progress-fill ${getColorClass(coverage.branches.percentage)}" 
               style="width: ${coverage.branches.percentage}%"></div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-title">Function Coverage</div>
        <div class="metric-value ${getColorClass(coverage.functions.percentage)}">
          ${coverage.functions.percentage.toFixed(1)}%
        </div>
        <div class="metric-subtitle">${coverage.functions.covered} / ${coverage.functions.total} functions</div>
        <div class="progress-bar">
          <div class="progress-fill ${getColorClass(coverage.functions.percentage)}" 
               style="width: ${coverage.functions.percentage}%"></div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-title">Files Analyzed</div>
        <div class="metric-value">${coverage.files.length}</div>
        <div class="metric-subtitle">source files</div>
      </div>
    </div>`;
  }

  /**
   * Render test results section
   */
  private renderTestResults(results: TestResult): string {
    const successRate = results.total > 0 ? (results.passed / results.total) * 100 : 0;
    const statusColor = results.failed === 0 ? 'green' : 'red';

    return `
    <div class="section">
      <h2>🧪 Test Results</h2>
      <div class="metrics-grid">
        <div class="metric-card">
          <div class="metric-title">Tests Passed</div>
          <div class="metric-value green">${results.passed}</div>
          <div class="metric-subtitle">of ${results.total} total</div>
        </div>

        <div class="metric-card">
          <div class="metric-title">Tests Failed</div>
          <div class="metric-value ${statusColor}">${results.failed}</div>
          <div class="metric-subtitle">${results.skipped} skipped</div>
        </div>

        <div class="metric-card">
          <div class="metric-title">Success Rate</div>
          <div class="metric-value ${statusColor}">${successRate.toFixed(1)}%</div>
          <div class="metric-subtitle">pass rate</div>
        </div>

        <div class="metric-card">
          <div class="metric-title">Duration</div>
          <div class="metric-value">${(results.duration / 1000).toFixed(2)}s</div>
          <div class="metric-subtitle">execution time</div>
        </div>
      </div>

      ${results.failures.length > 0 ? `
        <h3>Failed Tests</h3>
        <table>
          <thead>
            <tr>
              <th>Test Name</th>
              <th>Error Message</th>
            </tr>
          </thead>
          <tbody>
            ${results.failures.map(f => `
              <tr>
                <td>${this.escapeHtml(f.testName)}</td>
                <td>${this.escapeHtml(f.message)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      ` : '<p style="color: #4caf50; text-align: center; margin-top: 20px;">✅ All tests passed!</p>'}
    </div>`;
  }

  /**
   * Render recommendations
   */
  private renderRecommendations(coverage: CoverageData | null | undefined, testResults: TestResult | null | undefined, threshold: number): string {
    const recommendations: string[] = [];

    if (coverage) {
      if (coverage.lines.percentage < threshold) {
        recommendations.push(`📈 Increase line coverage from ${coverage.lines.percentage.toFixed(1)}% to ${threshold}%`);
      }
      if (coverage.branches.percentage < threshold) {
        recommendations.push(`🔀 Improve branch coverage from ${coverage.branches.percentage.toFixed(1)}% to ${threshold}%`);
      }
      if (coverage.lines.percentage >= threshold && coverage.branches.percentage >= threshold) {
        recommendations.push('✅ Excellent coverage! Consider adding integration tests.');
      }
    }

    if (testResults) {
      if (testResults.failed > 0) {
        recommendations.push(`❌ Fix ${testResults.failed} failing test${testResults.failed > 1 ? 's' : ''}`);
      }
      if (testResults.total < 10) {
        recommendations.push('📝 Add more test cases to improve confidence');
      }
    }

    if (recommendations.length === 0) {
      recommendations.push('💡 Run tests to see recommendations');
    }

    return `<ul>${recommendations.map(r => `<li>${r}</li>`).join('')}</ul>`;
  }

  /**
   * Escape HTML characters
   */
  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}
