/**
 * Configuration Manager
 * Handles VS Code settings and user configuration
 */

import * as vscode from 'vscode';
import { ExtensionConfig } from './types';

export class ConfigurationManager {
  private config: ExtensionConfig;

  constructor() {
    this.config = this.loadConfiguration();
  }

  /**
   * Load configuration from VS Code settings
   */
  private loadConfiguration(): ExtensionConfig {
    const config = vscode.workspace.getConfiguration('smarttestgen');

    return {
      aiProvider: config.get<'openai' | 'gemini' | 'local'>('aiProvider', 'gemini'),
      openaiApiKey: config.get<string>('openaiApiKey', ''),
      openaiModel: config.get<string>('openaiModel', 'gpt-4o'),
      geminiApiKey: config.get<string>('geminiApiKey', ''),
      geminiModel: config.get<string>('geminiModel', 'gemini-2.0-flash-exp'),
      localModelEndpoint: config.get<string>('localModelEndpoint', 'http://localhost:11434'),
      localModelName: config.get<string>('localModelName', 'deepseek-coder:6.7b'),
      coverageThreshold: config.get<number>('coverageThreshold', 80),
      javascript: {
        framework: config.get<'jest' | 'mocha' | 'vitest'>('javascript.framework', 'jest'),
      },
      python: {
        framework: config.get<'pytest' | 'unittest'>('python.framework', 'pytest'),
      },
      java: {
        framework: config.get<'junit5' | 'junit4' | 'testng'>('java.framework', 'junit5'),
      },
      outputDirectory: config.get<string>('outputDirectory', 'tests'),
      reportsDirectory: config.get<string>('reportsDirectory', 'reports'),
      generatePerformanceTests: config.get<boolean>('generatePerformanceTests', false),
      autoRunTests: config.get<boolean>('autoRunTests', false),
      showCoverageInEditor: config.get<boolean>('showCoverageInEditor', true),
    };
  }

  /**
   * Get current configuration
   */
  public getConfig(): ExtensionConfig {
    return this.config;
  }

  /**
   * Refresh configuration from settings
   */
  public refresh(): void {
    this.config = this.loadConfiguration();
  }

  /**
   * Get framework for language
   */
  public getFramework(language: 'javascript' | 'typescript' | 'python' | 'java'): string {
    switch (language) {
      case 'javascript':
      case 'typescript':
        return this.config.javascript.framework;
      case 'python':
        return this.config.python.framework;
      case 'java':
        return this.config.java.framework;
      default:
        return '';
    }
  }

  /**
   * Validate API key is configured
   */
  public validateAIConfig(): boolean {
    if (this.config.aiProvider === 'openai') {
      return this.config.openaiApiKey.length > 0;
    } else if (this.config.aiProvider === 'gemini') {
      return this.config.geminiApiKey.length > 0;
    }
    return true; // Local provider doesn't need API key
  }
}
