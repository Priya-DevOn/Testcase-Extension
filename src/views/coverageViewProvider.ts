/**
 * Coverage View Provider
 * Displays coverage summary in the sidebar
 */

import * as vscode from 'vscode';
import { CoverageData } from '../types';

export class CoverageViewProvider implements vscode.TreeDataProvider<CoverageItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<CoverageItem | undefined | null | void> = new vscode.EventEmitter<CoverageItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<CoverageItem | undefined | null | void> = this._onDidChangeTreeData.event;

  private coverage: CoverageData | null = null;

  /**
   * Update coverage data
   */
  updateCoverage(coverage: CoverageData): void {
    this.coverage = coverage;
    this._onDidChangeTreeData.fire();
  }

  /**
   * Get tree item
   */
  getTreeItem(element: CoverageItem): vscode.TreeItem {
    return element;
  }

  /**
   * Get children
   */
  getChildren(element?: CoverageItem): Thenable<CoverageItem[]> {
    if (!this.coverage) {
      return Promise.resolve([]);
    }

    if (!element) {
      // Root level - show summary
      return Promise.resolve([
        new CoverageItem(
          `Lines: ${this.coverage.lines.percentage.toFixed(1)}%`,
          `${this.coverage.lines.covered} / ${this.coverage.lines.total}`,
          vscode.TreeItemCollapsibleState.None,
          this.getIconForPercentage(this.coverage.lines.percentage)
        ),
        new CoverageItem(
          `Branches: ${this.coverage.branches.percentage.toFixed(1)}%`,
          `${this.coverage.branches.covered} / ${this.coverage.branches.total}`,
          vscode.TreeItemCollapsibleState.None,
          this.getIconForPercentage(this.coverage.branches.percentage)
        ),
        new CoverageItem(
          `Functions: ${this.coverage.functions.percentage.toFixed(1)}%`,
          `${this.coverage.functions.covered} / ${this.coverage.functions.total}`,
          vscode.TreeItemCollapsibleState.None,
          this.getIconForPercentage(this.coverage.functions.percentage)
        ),
        new CoverageItem(
          `Files: ${this.coverage.files.length}`,
          'analyzed',
          vscode.TreeItemCollapsibleState.None,
          'file'
        ),
      ]);
    }

    return Promise.resolve([]);
  }

  /**
   * Get icon based on coverage percentage
   */
  private getIconForPercentage(percentage: number): string {
    if (percentage >= 80) {
      return 'pass';
    } else if (percentage >= 60) {
      return 'warning';
    } else {
      return 'error';
    }
  }
}

class CoverageItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly description: string,
    public readonly collapsibleState: vscode.TreeItemCollapsibleState,
    public readonly iconName: string
  ) {
    super(label, collapsibleState);
    this.description = description;
    this.iconPath = new vscode.ThemeIcon(iconName);
  }
}
