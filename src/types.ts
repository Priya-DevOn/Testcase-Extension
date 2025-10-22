/**
 * Core type definitions for SmartTestGen extension
 */

export interface ExtensionConfig {
  aiProvider: 'openai' | 'gemini' | 'local';
  openaiApiKey: string;
  openaiModel: string;
  geminiApiKey: string;
  geminiModel: string;
  localModelEndpoint: string;
  localModelName: string;
  coverageThreshold: number;
  javascript: {
    framework: 'jest' | 'mocha' | 'vitest';
  };
  python: {
    framework: 'pytest' | 'unittest';
  };
  java: {
    framework: 'junit5' | 'junit4' | 'testng';
  };
  outputDirectory: string;
  reportsDirectory: string;
  generatePerformanceTests: boolean;
  autoRunTests: boolean;
  showCoverageInEditor: boolean;
}

export interface TestGenerationRequest {
  filePath: string;
  language: SupportedLanguage;
  sourceCode: string;
  selectedCode?: string;
  framework?: string;
}

export interface GeneratedTest {
  fileName: string;
  content: string;
  framework: string;
  testCount: number;
}

export interface TestResult {
  framework: string;
  passed: number;
  failed: number;
  skipped: number;
  total: number;
  duration: number;
  failures: TestFailure[];
}

export interface TestFailure {
  testName: string;
  message: string;
  stackTrace?: string;
}

export interface CoverageData {
  lines: {
    total: number;
    covered: number;
    percentage: number;
  };
  branches: {
    total: number;
    covered: number;
    percentage: number;
  };
  functions: {
    total: number;
    covered: number;
    percentage: number;
  };
  statements: {
    total: number;
    covered: number;
    percentage: number;
  };
  files: FileCoverage[];
}

export interface FileCoverage {
  path: string;
  lines: LineCoverage[];
  lineRate: number;
  branchRate: number;
}

export interface LineCoverage {
  line: number;
  hit: number;
  branch?: boolean;
  branchData?: {
    covered: number;
    total: number;
  };
}

export interface QualityMetrics {
  coverage: CoverageData;
  testResults: TestResult;
  complexityScore?: number;
  qualityGate: 'passed' | 'failed';
  suggestions: string[];
}

export type SupportedLanguage = 'javascript' | 'typescript' | 'python' | 'java';

export interface AIGeneratorOptions {
  provider: 'openai' | 'local';
  apiKey?: string;
  model?: string;
  endpoint?: string;
}

export interface AISuggestion {
  type: 'missing-test' | 'edge-case' | 'performance' | 'integration';
  description: string;
  priority: 'high' | 'medium' | 'low';
  suggestedCode?: string;
}
