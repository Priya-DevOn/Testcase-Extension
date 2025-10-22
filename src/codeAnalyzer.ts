/**
 * Advanced Code Analyzer
 * Deep code analysis using AST parsing and pattern recognition
 */

import * as vscode from 'vscode';
import { SupportedLanguage } from './types';

export interface CodeAnalysis {
  language: SupportedLanguage;
  complexity: ComplexityMetrics;
  patterns: DetectedPattern[];
  dependencies: DependencyInfo[];
  codeSmells: CodeSmell[];
  testStrategies: TestStrategy[];
  securityConcerns: SecurityConcern[];
  edgeCases: EdgeCase[];
}

export interface ComplexityMetrics {
  cyclomaticComplexity: number;
  cognitiveComplexity: number;
  linesOfCode: number;
  numberOfMethods: number;
  maxNestingDepth: number;
  numberOfBranches: number;
}

export interface DetectedPattern {
  type: 'singleton' | 'factory' | 'observer' | 'strategy' | 'repository' | 'service' | 'controller' | 'model' | 'util';
  confidence: number;
  testApproach: string;
}

export interface DependencyInfo {
  name: string;
  type: 'external' | 'internal' | 'builtin';
  mockable: boolean;
  testingStrategy: string;
}

export interface CodeSmell {
  type: string;
  line: number;
  severity: 'low' | 'medium' | 'high';
  description: string;
  testImpact: string;
}

export interface TestStrategy {
  name: string;
  reason: string;
  priority: number;
  techniques: string[];
}

export interface SecurityConcern {
  type: string;
  line: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  testApproach: string;
}

export interface EdgeCase {
  scenario: string;
  inputs: string[];
  expectedBehavior: string;
  priority: number;
}

export class CodeAnalyzer {
  /**
   * Perform comprehensive code analysis
   */
  async analyzeCode(code: string, language: SupportedLanguage): Promise<CodeAnalysis> {
    const complexity = this.analyzeComplexity(code, language);
    const patterns = this.detectPatterns(code, language);
    const dependencies = this.analyzeDependencies(code, language);
    const codeSmells = this.detectCodeSmells(code, language);
    const testStrategies = this.determineTestStrategies(code, complexity, patterns);
    const securityConcerns = this.analyzeSecurityConcerns(code, language);
    const edgeCases = this.identifyEdgeCases(code, language);

    return {
      language,
      complexity,
      patterns,
      dependencies,
      codeSmells,
      testStrategies,
      securityConcerns,
      edgeCases,
    };
  }

  /**
   * Calculate cyclomatic and cognitive complexity
   */
  private analyzeComplexity(code: string, language: SupportedLanguage): ComplexityMetrics {
    const lines = code.split('\n');
    const linesOfCode = lines.filter(line => line.trim() && !line.trim().startsWith('//')).length;

    // Count control flow statements for cyclomatic complexity
    const controlFlowPatterns = [
      /\bif\s*\(/g,
      /\belse\s+if\s*\(/g,
      /\bwhile\s*\(/g,
      /\bfor\s*\(/g,
      /\bcase\s+/g,
      /\bcatch\s*\(/g,
      /&&|\|\|/g,
      /\?.*:/g, // ternary
    ];

    let cyclomaticComplexity = 1; // Base complexity
    for (const pattern of controlFlowPatterns) {
      const matches = code.match(pattern);
      if (matches) {
        cyclomaticComplexity += matches.length;
      }
    }

    // Calculate cognitive complexity (considers nesting)
    let cognitiveComplexity = 0;
    let nestingLevel = 0;
    
    for (const line of lines) {
      const trimmed = line.trim();
      
      // Increase nesting
      if (trimmed.match(/\b(if|for|while|switch|try|catch|function|=>)\b.*\{/)) {
        nestingLevel++;
      }
      
      // Add complexity based on control flow and nesting
      if (trimmed.match(/\b(if|else|for|while|case|catch)\b/)) {
        cognitiveComplexity += (1 + nestingLevel);
      }
      
      // Decrease nesting
      if (trimmed.includes('}')) {
        nestingLevel = Math.max(0, nestingLevel - 1);
      }
    }

    // Count methods
    const methodPatterns: { [key in SupportedLanguage]: RegExp } = {
      javascript: /\b(function\s+\w+|const\s+\w+\s*=\s*\(.*?\)\s*=>|\w+\s*\(.*?\)\s*\{)/g,
      typescript: /\b(function\s+\w+|const\s+\w+\s*=\s*\(.*?\)\s*=>|\w+\s*\(.*?\)\s*\{|public|private|protected)\s+\w+\s*\(/g,
      python: /\bdef\s+\w+\s*\(/g,
      java: /(public|private|protected)\s+\w+\s+\w+\s*\(/g,
    };

    const methodMatches = code.match(methodPatterns[language]);
    const numberOfMethods = methodMatches ? methodMatches.length : 0;

    // Max nesting depth
    let maxNestingDepth = 0;
    let currentDepth = 0;
    for (const char of code) {
      if (char === '{') {
        currentDepth++;
        maxNestingDepth = Math.max(maxNestingDepth, currentDepth);
      } else if (char === '}') {
        currentDepth--;
      }
    }

    // Count branches
    const branchMatches = code.match(/\b(if|else|case|catch)\b/g);
    const numberOfBranches = branchMatches ? branchMatches.length : 0;

    return {
      cyclomaticComplexity,
      cognitiveComplexity,
      linesOfCode,
      numberOfMethods,
      maxNestingDepth,
      numberOfBranches,
    };
  }

  /**
   * Detect architectural and design patterns
   */
  private detectPatterns(code: string, language: SupportedLanguage): DetectedPattern[] {
    const patterns: DetectedPattern[] = [];

    // Singleton pattern
    if (code.match(/private\s+(static\s+)?instance|getInstance\(\)/)) {
      patterns.push({
        type: 'singleton',
        confidence: 0.9,
        testApproach: 'Test instance uniqueness, thread safety, lazy initialization',
      });
    }

    // Factory pattern
    if (code.match(/create\w+|make\w+|build\w+/i) && code.match(/new\s+\w+/)) {
      patterns.push({
        type: 'factory',
        confidence: 0.8,
        testApproach: 'Test object creation with different parameters, verify object types',
      });
    }

    // Repository pattern
    if (code.match(/Repository/i) && code.match(/\b(find|get|save|delete|update)\b/)) {
      patterns.push({
        type: 'repository',
        confidence: 0.95,
        testApproach: 'Use in-memory store, test CRUD operations, data integrity, transactions',
      });
    }

    // Service pattern
    if (code.match(/Service/i) || (code.match(/\bclass\s+\w+/) && code.match(/constructor.*\w+Repository|\w+Service/))) {
      patterns.push({
        type: 'service',
        confidence: 0.85,
        testApproach: 'Mock dependencies, test business logic, validation, error handling',
      });
    }

    // Model/Entity pattern
    if (code.match(/\bclass\s+\w+/) && code.match(/constructor|this\.\w+\s*=/) && !code.match(/function|method/i)) {
      patterns.push({
        type: 'model',
        confidence: 0.7,
        testApproach: 'Test validation, getters/setters, computed properties, serialization',
      });
    }

    // Observer pattern
    if (code.match(/subscribe|addEventListener|on\(|emit\(/)) {
      patterns.push({
        type: 'observer',
        confidence: 0.85,
        testApproach: 'Test event subscriptions, notifications, multiple observers',
      });
    }

    // Controller pattern (web)
    if (code.match(/Controller/i) && code.match(/@(Get|Post|Put|Delete)|router\.|app\.(get|post)/)) {
      patterns.push({
        type: 'controller',
        confidence: 0.9,
        testApproach: 'Test HTTP endpoints, request/response, status codes, middleware',
      });
    }

    return patterns;
  }

  /**
   * Analyze dependencies and their testability
   */
  private analyzeDependencies(code: string, language: SupportedLanguage): DependencyInfo[] {
    const dependencies: DependencyInfo[] = [];
    const importPatterns: { [key in SupportedLanguage]: RegExp } = {
      javascript: /(?:import|require)\s*(?:\{[^}]+\}|[\w]+)\s*from\s*['"]([^'"]+)['"]/g,
      typescript: /import\s*(?:\{[^}]+\}|[\w]+)\s*from\s*['"]([^'"]+)['"]/g,
      python: /(?:from\s+([\w.]+)\s+import|import\s+([\w.]+))/g,
      java: /import\s+([\w.]+);/g,
    };

    const pattern = importPatterns[language];
    let match;
    
    while ((match = pattern.exec(code)) !== null) {
      const depName = match[1] || match[2];
      const isExternal = !depName.startsWith('.') && !depName.startsWith('/');
      
      dependencies.push({
        name: depName,
        type: isExternal ? 'external' : 'internal',
        mockable: true,
        testingStrategy: isExternal 
          ? 'Mock external dependency with test doubles'
          : 'Use real implementation or mock based on complexity',
      });
    }

    return dependencies;
  }

  /**
   * Detect code smells that affect testability
   */
  private detectCodeSmells(code: string, language: SupportedLanguage): CodeSmell[] {
    const smells: CodeSmell[] = [];
    const lines = code.split('\n');

    lines.forEach((line, index) => {
      // Long parameter list
      if (line.match(/\((?:[^)]*,){5,}[^)]*\)/)) {
        smells.push({
          type: 'Long Parameter List',
          line: index + 1,
          severity: 'medium',
          description: 'Function has too many parameters',
          testImpact: 'Difficult to set up test cases, consider parameter object pattern',
        });
      }

      // God method (very long function)
      const functionStart = line.match(/function\s+\w+|=>\s*\{|def\s+\w+/);
      if (functionStart) {
        let braceCount = 0;
        let length = 0;
        for (let i = index; i < lines.length; i++) {
          braceCount += (lines[i].match(/\{/g) || []).length;
          braceCount -= (lines[i].match(/\}/g) || []).length;
          length++;
          if (braceCount === 0 && length > 50) {
            smells.push({
              type: 'God Method',
              line: index + 1,
              severity: 'high',
              description: 'Function is too long (>50 lines)',
              testImpact: 'Break into smaller functions for better testability',
            });
            break;
          }
        }
      }

      // Hard-coded values
      if (line.match(/=\s*(?:'[^']{10,}'|"[^"]{10,}"|https?:|\/\w+\/)/)) {
        smells.push({
          type: 'Magic Values',
          line: index + 1,
          severity: 'low',
          description: 'Hard-coded string or URL detected',
          testImpact: 'Extract to constants for easier test configuration',
        });
      }

      // Multiple responsibilities (class with many methods)
      // Checked separately for classes
    });

    return smells;
  }

  /**
   * Determine optimal test strategies based on code analysis
   */
  private determineTestStrategies(
    code: string,
    complexity: ComplexityMetrics,
    patterns: DetectedPattern[]
  ): TestStrategy[] {
    const strategies: TestStrategy[] = [];

    // Always include unit testing
    strategies.push({
      name: 'Unit Testing',
      reason: 'Test individual methods in isolation',
      priority: 1,
      techniques: ['Arrange-Act-Assert', 'Given-When-Then', 'Test Doubles'],
    });

    // High complexity requires more test techniques
    if (complexity.cyclomaticComplexity > 10) {
      strategies.push({
        name: 'Boundary Value Analysis',
        reason: `High cyclomatic complexity (${complexity.cyclomaticComplexity})`,
        priority: 2,
        techniques: ['Test edge values', 'Min/max boundaries', 'Off-by-one errors'],
      });

      strategies.push({
        name: 'Decision Table Testing',
        reason: 'Multiple conditional branches detected',
        priority: 3,
        techniques: ['Enumerate all condition combinations', 'Test each decision path'],
      });
    }

    // Repository pattern needs data-driven tests
    if (patterns.some(p => p.type === 'repository')) {
      strategies.push({
        name: 'Data-Driven Testing',
        reason: 'Repository pattern detected',
        priority: 2,
        techniques: ['Test with various data sets', 'Empty/null handling', 'Duplicate detection'],
      });
    }

    // Service layer needs integration testing
    if (patterns.some(p => p.type === 'service')) {
      strategies.push({
        name: 'Integration Testing',
        reason: 'Service layer with dependencies detected',
        priority: 3,
        techniques: ['Mock external services', 'Test dependency injection', 'Error propagation'],
      });
    }

    // Security-sensitive code
    if (code.match(/password|auth|token|session|crypto|hash/i)) {
      strategies.push({
        name: 'Security Testing',
        reason: 'Security-sensitive operations detected',
        priority: 1,
        techniques: ['Test authentication/authorization', 'Injection attacks', 'Input validation'],
      });
    }

    // Property-based testing for complex logic
    if (complexity.cognitiveComplexity > 15) {
      strategies.push({
        name: 'Property-Based Testing',
        reason: `High cognitive complexity (${complexity.cognitiveComplexity})`,
        priority: 4,
        techniques: ['Define invariants', 'Generate random inputs', 'Test properties hold'],
      });
    }

    return strategies.sort((a, b) => a.priority - b.priority);
  }

  /**
   * Identify security concerns that need testing
   */
  private analyzeSecurityConcerns(code: string, language: SupportedLanguage): SecurityConcern[] {
    const concerns: SecurityConcern[] = [];
    const lines = code.split('\n');

    lines.forEach((line, index) => {
      // SQL Injection risk
      if (line.match(/query|execute|sql/i) && line.match(/[+]\s*\w+|`\$\{|\$\{.*\}/)) {
        concerns.push({
          type: 'SQL Injection',
          line: index + 1,
          severity: 'critical',
          description: 'Potential SQL injection via string concatenation',
          testApproach: 'Test with malicious SQL inputs, verify parameterized queries',
        });
      }

      // XSS risk
      if (line.match(/innerHTML|dangerouslySetInnerHTML/) && !line.match(/sanitize|escape/i)) {
        concerns.push({
          type: 'XSS Vulnerability',
          line: index + 1,
          severity: 'high',
          description: 'Unescaped HTML insertion',
          testApproach: 'Test with script tags, verify sanitization',
        });
      }

      // Authentication bypass
      if (line.match(/password|auth/i) && line.match(/==\s*['""]|!=\s*['""]|===\s*null/)) {
        concerns.push({
          type: 'Authentication Issue',
          line: index + 1,
          severity: 'critical',
          description: 'Weak authentication check',
          testApproach: 'Test with empty/null values, bypass attempts',
        });
      }

      // Hardcoded secrets
      if (line.match(/api[_-]?key|secret|password|token/i) && line.match(/=\s*['"'][^'"]{10,}['"']/)) {
        concerns.push({
          type: 'Hardcoded Secrets',
          line: index + 1,
          severity: 'high',
          description: 'Hardcoded credentials or secrets',
          testApproach: 'Verify secrets loaded from environment/config',
        });
      }

      // CSRF vulnerability
      if (line.match(/@Post|@Put|@Delete|router\.post|app\.post/i) && !line.match(/csrf/i)) {
        concerns.push({
          type: 'CSRF Risk',
          line: index + 1,
          severity: 'medium',
          description: 'State-changing endpoint without CSRF protection',
          testApproach: 'Test CSRF token validation',
        });
      }
    });

    return concerns;
  }

  /**
   * Identify edge cases automatically
   */
  private identifyEdgeCases(code: string, language: SupportedLanguage): EdgeCase[] {
    const edgeCases: EdgeCase[] = [];

    // Null/undefined handling
    if (code.match(/\w+\.\w+|\w+\[/)) {
      edgeCases.push({
        scenario: 'Null/Undefined Input',
        inputs: ['null', 'undefined', '\'\'', '[]', '{}'],
        expectedBehavior: 'Should handle gracefully without errors',
        priority: 1,
      });
    }

    // Array operations
    if (code.match(/\.(map|filter|reduce|forEach|find|slice)\(/)) {
      edgeCases.push({
        scenario: 'Empty Array',
        inputs: ['[]'],
        expectedBehavior: 'Should handle empty arrays correctly',
        priority: 1,
      });
    }

    // String operations
    if (code.match(/\.(?:toLowerCase|toUpperCase|trim|split|substring|indexOf)\(/)) {
      edgeCases.push({
        scenario: 'Empty/Whitespace String',
        inputs: ['\'\'', '\' \'', '\'\\n\\t\''],
        expectedBehavior: 'Should handle empty and whitespace strings',
        priority: 2,
      });
    }

    // Numeric operations
    if (code.match(/[+\-*/]\s*\w+|Math\./)) {
      edgeCases.push({
        scenario: 'Boundary Numbers',
        inputs: ['0', '-1', 'Number.MAX_SAFE_INTEGER', 'Infinity', 'NaN'],
        expectedBehavior: 'Should handle edge numeric values',
        priority: 2,
      });
    }

    // Division operations
    if (code.match(/\/\s*\w+/)) {
      edgeCases.push({
        scenario: 'Division by Zero',
        inputs: ['0'],
        expectedBehavior: 'Should handle division by zero gracefully',
        priority: 1,
      });
    }

    // Loops
    if (code.match(/\bfor\s*\(|while\s*\(/)) {
      edgeCases.push({
        scenario: 'Loop Boundaries',
        inputs: ['Empty collection', 'Single item', 'Large collection'],
        expectedBehavior: 'Should handle all collection sizes',
        priority: 2,
      });
    }

    // Date/Time operations
    if (code.match(/new Date|Date\.|moment|dayjs/)) {
      edgeCases.push({
        scenario: 'Date Edge Cases',
        inputs: ['Invalid date', 'Leap year', 'Timezone boundaries'],
        expectedBehavior: 'Should handle date edge cases',
        priority: 3,
      });
    }

    // Email validation
    if (code.match(/email|@.*\./)) {
      edgeCases.push({
        scenario: 'Email Validation',
        inputs: ['Invalid format', 'Missing @', 'Multiple @', 'No domain'],
        expectedBehavior: 'Should validate email format correctly',
        priority: 2,
      });
    }

    return edgeCases.sort((a, b) => a.priority - b.priority);
  }
}
