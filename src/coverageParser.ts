/**
 * Coverage Parser
 * Parses and visualizes coverage data from multiple formats
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import lcovParse = require('lcov-parse');
import { XMLParser } from 'fast-xml-parser';
import { ConfigurationManager } from './configurationManager';
import { CoverageData, FileCoverage, LineCoverage } from './types';

export class CoverageParser {
  private configManager: ConfigurationManager;
  private coveredDecoration: vscode.TextEditorDecorationType;
  private uncoveredDecoration: vscode.TextEditorDecorationType;
  private partialDecoration: vscode.TextEditorDecorationType;
  private currentCoverage: CoverageData | null = null;

  constructor(configManager: ConfigurationManager) {
    this.configManager = configManager;

    // Define decorations for coverage visualization
    this.coveredDecoration = vscode.window.createTextEditorDecorationType({
      backgroundColor: 'rgba(0, 255, 0, 0.1)',
      isWholeLine: true,
      overviewRulerColor: 'green',
      overviewRulerLane: vscode.OverviewRulerLane.Left,
    });

    this.uncoveredDecoration = vscode.window.createTextEditorDecorationType({
      backgroundColor: 'rgba(255, 0, 0, 0.1)',
      isWholeLine: true,
      overviewRulerColor: 'red',
      overviewRulerLane: vscode.OverviewRulerLane.Left,
    });

    this.partialDecoration = vscode.window.createTextEditorDecorationType({
      backgroundColor: 'rgba(255, 255, 0, 0.1)',
      isWholeLine: true,
      overviewRulerColor: 'yellow',
      overviewRulerLane: vscode.OverviewRulerLane.Left,
    });
  }

  /**
   * Parse coverage data from workspace
   */
  async parseCoverage(workspacePath: string): Promise<CoverageData | null> {
    // Try to find coverage files
    const lcovPath = path.join(workspacePath, 'coverage', 'lcov.info');
    const coberturaPath = path.join(workspacePath, 'coverage', 'cobertura-coverage.xml');
    const jacocoPath = path.join(workspacePath, 'target', 'site', 'jacoco', 'jacoco.xml');

    let coverage: CoverageData | null = null;

    if (fs.existsSync(lcovPath)) {
      coverage = await this.parseLcov(lcovPath);
    } else if (fs.existsSync(coberturaPath)) {
      coverage = await this.parseCobertura(coberturaPath);
    } else if (fs.existsSync(jacocoPath)) {
      coverage = await this.parseJacoco(jacocoPath);
    }

    if (coverage) {
      this.currentCoverage = coverage;
    }

    return coverage;
  }

  /**
   * Parse LCOV format (Jest, JavaScript)
   */
  private parseLcov(filePath: string): Promise<CoverageData> {
    return new Promise((resolve, reject) => {
      lcovParse(filePath, (err: Error | null, data: any) => {
        if (err) {
          reject(err);
          return;
        }

        const files: FileCoverage[] = [];
        let totalLines = 0;
        let coveredLines = 0;
        let totalBranches = 0;
        let coveredBranches = 0;
        let totalFunctions = 0;
        let coveredFunctions = 0;

        for (const file of data) {
          const lines: LineCoverage[] = [];

          // Process lines
          for (const line of file.lines.details) {
            lines.push({
              line: line.line,
              hit: line.hit,
            });

            totalLines++;
            if (line.hit > 0) {
              coveredLines++;
            }
          }

          // Process branches
          if (file.branches && file.branches.details) {
            for (const branch of file.branches.details) {
              totalBranches++;
              if (branch.taken > 0) {
                coveredBranches++;
              }

              // Add branch info to line
              const lineIdx = lines.findIndex(l => l.line === branch.line);
              if (lineIdx !== -1) {
                lines[lineIdx].branch = true;
                lines[lineIdx].branchData = {
                  covered: branch.taken > 0 ? 1 : 0,
                  total: 1,
                };
              }
            }
          }

          // Process functions
          if (file.functions && file.functions.details) {
            totalFunctions += file.functions.found;
            coveredFunctions += file.functions.hit;
          }

          files.push({
            path: file.file,
            lines,
            lineRate: file.lines.hit / file.lines.found,
            branchRate: file.branches ? file.branches.hit / file.branches.found : 1,
          });
        }

        const coverage: CoverageData = {
          lines: {
            total: totalLines,
            covered: coveredLines,
            percentage: totalLines > 0 ? (coveredLines / totalLines) * 100 : 0,
          },
          branches: {
            total: totalBranches,
            covered: coveredBranches,
            percentage: totalBranches > 0 ? (coveredBranches / totalBranches) * 100 : 0,
          },
          functions: {
            total: totalFunctions,
            covered: coveredFunctions,
            percentage: totalFunctions > 0 ? (coveredFunctions / totalFunctions) * 100 : 0,
          },
          statements: {
            total: totalLines,
            covered: coveredLines,
            percentage: totalLines > 0 ? (coveredLines / totalLines) * 100 : 0,
          },
          files,
        };

        resolve(coverage);
      });
    });
  }

  /**
   * Parse Cobertura XML format (Python)
   */
  private async parseCobertura(filePath: string): Promise<CoverageData> {
    const xmlContent = fs.readFileSync(filePath, 'utf8');
    const parser = new XMLParser({ ignoreAttributes: false });
    const result = parser.parse(xmlContent);

    const coverage = result.coverage;
    const files: FileCoverage[] = [];

    // Parse packages and classes
    const packages = Array.isArray(coverage.packages.package) 
      ? coverage.packages.package 
      : [coverage.packages.package];

    for (const pkg of packages) {
      const classes = Array.isArray(pkg.classes.class) 
        ? pkg.classes.class 
        : [pkg.classes.class];

      for (const cls of classes) {
        const lines: LineCoverage[] = [];
        const linesData = Array.isArray(cls.lines.line) 
          ? cls.lines.line 
          : [cls.lines.line];

        for (const line of linesData) {
          lines.push({
            line: parseInt(line['@_number']),
            hit: parseInt(line['@_hits']),
            branch: line['@_branch'] === 'true',
          });
        }

        files.push({
          path: cls['@_filename'],
          lines,
          lineRate: parseFloat(cls['@_line-rate']),
          branchRate: parseFloat(cls['@_branch-rate']),
        });
      }
    }

    // Calculate totals
    const lineRate = parseFloat(coverage['@_line-rate']);
    const branchRate = parseFloat(coverage['@_branch-rate']);
    const linesValid = parseInt(coverage['@_lines-valid']);
    const linesCovered = parseInt(coverage['@_lines-covered']);
    const branchesValid = parseInt(coverage['@_branches-valid']);
    const branchesCovered = parseInt(coverage['@_branches-covered']);

    return {
      lines: {
        total: linesValid,
        covered: linesCovered,
        percentage: lineRate * 100,
      },
      branches: {
        total: branchesValid,
        covered: branchesCovered,
        percentage: branchRate * 100,
      },
      functions: {
        total: 0,
        covered: 0,
        percentage: 0,
      },
      statements: {
        total: linesValid,
        covered: linesCovered,
        percentage: lineRate * 100,
      },
      files,
    };
  }

  /**
   * Parse JaCoCo XML format (Java)
   */
  private async parseJacoco(filePath: string): Promise<CoverageData> {
    const xmlContent = fs.readFileSync(filePath, 'utf8');
    const parser = new XMLParser({ ignoreAttributes: false });
    const result = parser.parse(xmlContent);

    // Similar to Cobertura but with JaCoCo structure
    // This is a simplified version
    const report = result.report;
    const files: FileCoverage[] = [];

    let totalLines = 0;
    let coveredLines = 0;
    let totalBranches = 0;
    let coveredBranches = 0;

    // Extract counters
    const counters = Array.isArray(report.counter) ? report.counter : [report.counter];
    
    for (const counter of counters) {
      if (counter['@_type'] === 'LINE') {
        totalLines = parseInt(counter['@_missed']) + parseInt(counter['@_covered']);
        coveredLines = parseInt(counter['@_covered']);
      } else if (counter['@_type'] === 'BRANCH') {
        totalBranches = parseInt(counter['@_missed']) + parseInt(counter['@_covered']);
        coveredBranches = parseInt(counter['@_covered']);
      }
    }

    return {
      lines: {
        total: totalLines,
        covered: coveredLines,
        percentage: totalLines > 0 ? (coveredLines / totalLines) * 100 : 0,
      },
      branches: {
        total: totalBranches,
        covered: coveredBranches,
        percentage: totalBranches > 0 ? (coveredBranches / totalBranches) * 100 : 0,
      },
      functions: {
        total: 0,
        covered: 0,
        percentage: 0,
      },
      statements: {
        total: totalLines,
        covered: coveredLines,
        percentage: totalLines > 0 ? (coveredLines / totalLines) * 100 : 0,
      },
      files,
    };
  }

  /**
   * Update coverage decorations in editor
   */
  async updateCoverageDecorations(editor: vscode.TextEditor): Promise<void> {
    if (!this.currentCoverage || !this.configManager.getConfig().showCoverageInEditor) {
      return;
    }

    const filePath = editor.document.uri.fsPath;
    const fileCoverage = this.currentCoverage.files.find(f => 
      f.path.includes(path.basename(filePath)) || filePath.includes(f.path)
    );

    if (!fileCoverage) {
      return;
    }

    const covered: vscode.Range[] = [];
    const uncovered: vscode.Range[] = [];
    const partial: vscode.Range[] = [];

    for (const line of fileCoverage.lines) {
      const lineIndex = line.line - 1;
      const range = new vscode.Range(lineIndex, 0, lineIndex, 0);

      if (line.branch && line.branchData) {
        if (line.branchData.covered < line.branchData.total) {
          partial.push(range);
        } else if (line.hit > 0) {
          covered.push(range);
        } else {
          uncovered.push(range);
        }
      } else {
        if (line.hit > 0) {
          covered.push(range);
        } else {
          uncovered.push(range);
        }
      }
    }

    editor.setDecorations(this.coveredDecoration, covered);
    editor.setDecorations(this.uncoveredDecoration, uncovered);
    editor.setDecorations(this.partialDecoration, partial);
  }

  /**
   * Generate markdown coverage report
   */
  async generateMarkdownReport(coverage: CoverageData, workspacePath: string): Promise<void> {
    const config = this.configManager.getConfig();
    const reportsDir = path.join(workspacePath, config.reportsDirectory);

    // Create reports directory
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const reportPath = path.join(reportsDir, 'coverage-summary.md');

    const markdown = `# Coverage Summary Report

Generated: ${new Date().toLocaleString()}

## Overall Coverage

| Metric | Total | Covered | Percentage |
|--------|-------|---------|------------|
| Lines | ${coverage.lines.total} | ${coverage.lines.covered} | ${coverage.lines.percentage.toFixed(2)}% |
| Branches | ${coverage.branches.total} | ${coverage.branches.covered} | ${coverage.branches.percentage.toFixed(2)}% |
| Functions | ${coverage.functions.total} | ${coverage.functions.covered} | ${coverage.functions.percentage.toFixed(2)}% |
| Statements | ${coverage.statements.total} | ${coverage.statements.covered} | ${coverage.statements.percentage.toFixed(2)}% |

## Quality Gate

**Status:** ${coverage.lines.percentage >= config.coverageThreshold ? '✅ PASSED' : '❌ FAILED'}

**Threshold:** ${config.coverageThreshold}%

## File Coverage

${coverage.files.slice(0, 10).map(file => `
### ${path.basename(file.path)}

- Line Coverage: ${(file.lineRate * 100).toFixed(2)}%
- Branch Coverage: ${(file.branchRate * 100).toFixed(2)}%
- Uncovered Lines: ${file.lines.filter(l => l.hit === 0).length}
`).join('\n')}

${coverage.files.length > 10 ? `\n*... and ${coverage.files.length - 10} more files*` : ''}

---

*Report generated by SmartTestGen*
`;

    fs.writeFileSync(reportPath, markdown, 'utf8');
  }

  /**
   * Clear decorations
   */
  clearDecorations(editor: vscode.TextEditor): void {
    editor.setDecorations(this.coveredDecoration, []);
    editor.setDecorations(this.uncoveredDecoration, []);
    editor.setDecorations(this.partialDecoration, []);
  }
}
