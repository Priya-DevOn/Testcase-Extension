/**
 * Test Generator
 * AI-powered test case generation for multiple languages
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { ConfigurationManager } from './configurationManager';
import { AIGenerator } from './aiGenerator';
import { CodeAnalyzer } from './codeAnalyzer';
import { PromptEngineer } from './promptEngineer';
import { KnowledgeGraphService } from './knowledgeGraph';
import { TestGenerationRequest, GeneratedTest, AISuggestion, CoverageData } from './types';

export class TestGenerator {
  private aiGenerator: AIGenerator;
  private configManager: ConfigurationManager;
  private context: vscode.ExtensionContext;
  private codeAnalyzer: CodeAnalyzer;
  private promptEngineer: PromptEngineer;
  private graphService: KnowledgeGraphService;

  constructor(configManager: ConfigurationManager, context: vscode.ExtensionContext) {
    this.configManager = configManager;
    this.context = context;
    this.aiGenerator = new AIGenerator(configManager);
    this.codeAnalyzer = new CodeAnalyzer();
    this.promptEngineer = new PromptEngineer();
    this.graphService = new KnowledgeGraphService(context);
  }

  /**
   * Generate tests for given source code using advanced AI analysis
   */
  async generateTests(request: TestGenerationRequest, missingOnly: boolean = false): Promise<GeneratedTest | null> {
    // Validate AI configuration
    if (!this.configManager.validateAIConfig()) {
      const configure = await vscode.window.showErrorMessage(
        'AI API key not configured. Please set your OpenAI API key in settings.',
        'Open Settings'
      );
      
      if (configure === 'Open Settings') {
        vscode.commands.executeCommand('workbench.action.openSettings', 'smarttestgen.openaiApiKey');
      }
      return null;
    }

    // Show progress
    return vscode.window.withProgress({
      location: vscode.ProgressLocation.Notification,
      title: 'Generating world-class tests...',
      cancellable: false,
    }, async (progress) => {
      // Step 1: Analyze code deeply
      progress.report({ message: 'Analyzing code structure and patterns...' });
      const codeToTest = request.selectedCode || request.sourceCode;
      const analysis = await this.codeAnalyzer.analyzeCode(codeToTest, request.language);

      // Step 2: Get framework
      const framework = request.framework || this.configManager.getFramework(request.language);

      // Step 3: Build sophisticated prompt
      progress.report({ message: 'Building comprehensive test strategy...' });
      const prompt = this.promptEngineer.generateTestPrompt({
        code: codeToTest,
        language: request.language,
        framework,
        analysis,
        fileName: path.basename(request.filePath),
      });

      // Step 4: Generate test using AI
      progress.report({ message: 'AI is generating tests...' });
      const testCode = await this.aiGenerator.generateTest(prompt, request.language, framework);

      if (!testCode) {
        vscode.window.showErrorMessage('Failed to generate test code');
        return null;
      }

      // Step 5: Parse and format result
      const testCount = this.countTests(testCode, framework);
      const testFileName = this.generateTestFileName(request.filePath, request.language, framework);

      // Step 6: Update knowledge graph
      progress.report({ message: 'Updating knowledge graph...' });
      this.graphService.extractNodesFromAnalysis(request.filePath, analysis);
      this.graphService.recordTestGeneration(request.filePath, testFileName, testCount);

      // Show analysis summary
      this.showAnalysisSummary(analysis);

      return {
        fileName: testFileName,
        content: testCode,
        framework,
        testCount,
      };
    });
  }

  /**
   * Show code analysis summary to user
   */
  private showAnalysisSummary(analysis: any): void {
    const messages = [
      `📊 Complexity: Cyclomatic=${analysis.complexity.cyclomaticComplexity}, Cognitive=${analysis.complexity.cognitiveComplexity}`,
    ];

    if (analysis.patterns.length > 0) {
      messages.push(`🎯 Detected patterns: ${analysis.patterns.map((p: any) => p.type).join(', ')}`);
    }

    if (analysis.securityConcerns.length > 0) {
      messages.push(`🔒 Security tests included: ${analysis.securityConcerns.length} concerns`);
    }

    if (analysis.testStrategies.length > 0) {
      messages.push(`✅ Test strategies: ${analysis.testStrategies.map((s: any) => s.name).join(', ')}`);
    }

    vscode.window.showInformationMessage(
      `Tests generated with advanced analysis! ${messages.join(' | ')}`
    );
  }

  /**
   * Build AI prompt for test generation
   */
  private buildPrompt(request: TestGenerationRequest, framework: string, missingOnly: boolean): string {
    const codeToTest = request.selectedCode || request.sourceCode;
    const language = request.language === 'typescript' ? 'javascript' : request.language;

    let prompt = `You are an expert test engineer. Generate comprehensive ${framework} tests for the following ${language} code.\n\n`;

    if (missingOnly) {
      prompt += `Focus on generating tests for uncovered or edge cases that are likely missing.\n\n`;
    }

    prompt += `Requirements:\n`;
    prompt += `- Generate positive flow tests (happy path scenarios)\n`;
    prompt += `- Generate negative tests (error handling, invalid inputs)\n`;
    prompt += `- Generate edge case tests (boundary conditions, null/undefined, empty values)\n`;
    
    if (this.configManager.getConfig().generatePerformanceTests) {
      prompt += `- Include basic performance test stubs\n`;
    }

    prompt += `- Follow ${framework} best practices and conventions\n`;
    prompt += `- Include necessary imports and setup/teardown if needed\n`;
    prompt += `- Use descriptive test names that explain what is being tested\n`;
    prompt += `- Add comments explaining complex test scenarios\n\n`;

    prompt += `Source code to test:\n\`\`\`${language}\n${codeToTest}\n\`\`\`\n\n`;

    prompt += `Generate ONLY the test code, no explanations. Start directly with imports.`;

    return prompt;
  }

  /**
   * Generate test file name based on conventions
   */
  private generateTestFileName(sourcePath: string, language: string, framework: string): string {
    const parsed = path.parse(sourcePath);
    const baseName = parsed.name;

    switch (language) {
      case 'javascript':
      case 'typescript':
        if (framework === 'jest' || framework === 'vitest') {
          return `${baseName}.test${parsed.ext}`;
        } else if (framework === 'mocha') {
          return `${baseName}.spec${parsed.ext}`;
        }
        return `${baseName}.test${parsed.ext}`;

      case 'python':
        return `test_${baseName}.py`;

      case 'java':
        return `${baseName}Test.java`;

      default:
        return `${baseName}.test${parsed.ext}`;
    }
  }

  /**
   * Count number of tests in generated code
   */
  private countTests(testCode: string, framework: string): number {
    let count = 0;

    // JavaScript/TypeScript frameworks
    if (framework === 'jest' || framework === 'mocha' || framework === 'vitest') {
      const matches = testCode.match(/\b(test|it)\s*\(/g);
      count = matches ? matches.length : 0;
    }
    // Python frameworks
    else if (framework === 'pytest' || framework === 'unittest') {
      const matches = testCode.match(/def\s+test_\w+/g);
      count = matches ? matches.length : 0;
    }
    // Java frameworks
    else if (framework.includes('junit') || framework === 'testng') {
      const matches = testCode.match(/@Test/g);
      count = matches ? matches.length : 0;
    }

    return count;
  }

  /**
   * Save generated test file
   */
  async saveTestFile(test: GeneratedTest, sourcePath: string): Promise<string> {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      throw new Error('No workspace folder open');
    }

    const config = this.configManager.getConfig();
    const testDir = path.join(workspaceFolder.uri.fsPath, config.outputDirectory);

    // Create test directory if it doesn't exist
    if (!fs.existsSync(testDir)) {
      fs.mkdirSync(testDir, { recursive: true });
    }

    const testFilePath = path.join(testDir, test.fileName);

    // Write test file
    fs.writeFileSync(testFilePath, test.content, 'utf8');

    return testFilePath;
  }

  /**
   * Generate AI suggestions for improving coverage
   */
  async generateSuggestions(coverage: CoverageData): Promise<AISuggestion[]> {
    const suggestions: AISuggestion[] = [];

    // Analyze coverage gaps
    const lowCoverageFiles = coverage.files.filter(f => f.lineRate < 0.8);

    for (const file of lowCoverageFiles.slice(0, 5)) { // Limit to top 5 files
      const uncoveredLines = file.lines.filter(l => l.hit === 0);
      
      if (uncoveredLines.length > 0) {
        suggestions.push({
          type: 'missing-test',
          description: `${path.basename(file.path)}: ${uncoveredLines.length} uncovered lines (${(file.lineRate * 100).toFixed(1)}% coverage)`,
          priority: file.lineRate < 0.5 ? 'high' : 'medium',
        });
      }
    }

    // Add general suggestions
    if (coverage.branches.percentage < 80) {
      suggestions.push({
        type: 'edge-case',
        description: `Branch coverage is ${coverage.branches.percentage.toFixed(1)}%. Consider testing conditional logic paths.`,
        priority: 'high',
      });
    }

    if (suggestions.length === 0) {
      suggestions.push({
        type: 'edge-case',
        description: 'Coverage looks good! Consider adding integration tests.',
        priority: 'low',
      });
    }

    return suggestions;
  }

  /**
   * Get knowledge graph service
   */
  getGraphService(): KnowledgeGraphService {
    return this.graphService;
  }
}
