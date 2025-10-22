/**
 * Suggestions View Provider
 * Displays AI-generated suggestions in the sidebar
 */

import * as vscode from 'vscode';
import { AISuggestion } from '../types';

export class SuggestionsViewProvider implements vscode.TreeDataProvider<SuggestionItem> {
  private _onDidChangeTreeData: vscode.EventEmitter<SuggestionItem | undefined | null | void> = new vscode.EventEmitter<SuggestionItem | undefined | null | void>();
  readonly onDidChangeTreeData: vscode.Event<SuggestionItem | undefined | null | void> = this._onDidChangeTreeData.event;

  private suggestions: AISuggestion[] = [];

  /**
   * Update suggestions
   */
  updateSuggestions(suggestions: AISuggestion[]): void {
    this.suggestions = suggestions;
    this._onDidChangeTreeData.fire();
  }

  /**
   * Get tree item
   */
  getTreeItem(element: SuggestionItem): vscode.TreeItem {
    return element;
  }

  /**
   * Get children
   */
  getChildren(element?: SuggestionItem): Thenable<SuggestionItem[]> {
    if (!element) {
      if (this.suggestions.length === 0) {
        return Promise.resolve([
          new SuggestionItem(
            'No suggestions available',
            'Run tests with coverage to get suggestions',
            'info',
            'low'
          ),
        ]);
      }

      return Promise.resolve(
        this.suggestions.map(s => new SuggestionItem(
          s.description,
          s.type,
          this.getIconForType(s.type),
          s.priority
        ))
      );
    }

    return Promise.resolve([]);
  }

  /**
   * Get icon based on suggestion type
   */
  private getIconForType(type: string): string {
    switch (type) {
      case 'missing-test':
        return 'warning';
      case 'edge-case':
        return 'bug';
      case 'performance':
        return 'flame';
      case 'integration':
        return 'layers';
      default:
        return 'lightbulb';
    }
  }
}

class SuggestionItem extends vscode.TreeItem {
  constructor(
    public readonly label: string,
    public readonly description: string,
    public readonly iconName: string,
    public readonly priority: string
  ) {
    super(label, vscode.TreeItemCollapsibleState.None);
    this.description = description;
    this.iconPath = new vscode.ThemeIcon(iconName);
    this.tooltip = `${label}\nPriority: ${priority}`;
    
    // Color based on priority
    if (priority === 'high') {
      this.iconPath = new vscode.ThemeIcon(iconName, new vscode.ThemeColor('errorForeground'));
    } else if (priority === 'medium') {
      this.iconPath = new vscode.ThemeIcon(iconName, new vscode.ThemeColor('warningForeground'));
    }
  }
}
