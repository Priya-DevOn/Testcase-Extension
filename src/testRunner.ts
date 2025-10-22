/**
 * Test Runner
 * Executes tests and parses results
 */

import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import { spawn } from 'child_process';
import { ConfigurationManager } from './configurationManager';
import { TestResult, TestFailure } from './types';

export class TestRunner {
  private configManager: ConfigurationManager;
  private lastTestResult: TestResult | null = null;

  constructor(configManager: ConfigurationManager) {
    this.configManager = configManager;
  }

  /**
   * Run tests for the workspace
   */
  async runTests(workspacePath: string): Promise<TestResult> {
    // Detect test framework
    const framework = await this.detectFramework(workspacePath);

    if (!framework) {
      throw new Error('No test framework detected. Please ensure a supported framework is configured.');
    }

    // Run tests based on framework
    const result = await this.executeTests(workspacePath, framework);
    this.lastTestResult = result;

    return result;
  }

  /**
   * Get last test result
   */
  getLastTestResult(): TestResult | null {
    return this.lastTestResult;
  }

  /**
   * Detect test framework from project files
   */
  private async detectFramework(workspacePath: string): Promise<string | null> {
    const packageJsonPath = path.join(workspacePath, 'package.json');
    const requirementsTxtPath = path.join(workspacePath, 'requirements.txt');
    const pomXmlPath = path.join(workspacePath, 'pom.xml');
    const buildGradlePath = path.join(workspacePath, 'build.gradle');

    // Check for JavaScript/TypeScript frameworks
    if (fs.existsSync(packageJsonPath)) {
      const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
      const deps = { ...packageJson.dependencies, ...packageJson.devDependencies };

      if (deps.jest) {
        return 'jest';
      } else if (deps.vitest) {
        return 'vitest';
      } else if (deps.mocha) {
        return 'mocha';
      }
    }

    // Check for Python frameworks
    if (fs.existsSync(requirementsTxtPath)) {
      const requirements = fs.readFileSync(requirementsTxtPath, 'utf8');
      if (requirements.includes('pytest')) {
        return 'pytest';
      } else if (requirements.includes('unittest')) {
        return 'unittest';
      }
    }

    // Check for Java frameworks
    if (fs.existsSync(pomXmlPath)) {
      const pomContent = fs.readFileSync(pomXmlPath, 'utf8');
      if (pomContent.includes('junit-jupiter') || pomContent.includes('junit-5')) {
        return 'junit5';
      } else if (pomContent.includes('junit-4')) {
        return 'junit4';
      }
    }

    if (fs.existsSync(buildGradlePath)) {
      const gradleContent = fs.readFileSync(buildGradlePath, 'utf8');
      if (gradleContent.includes('junit-jupiter') || gradleContent.includes('junit-5')) {
        return 'junit5';
      }
    }

    // Fallback to configured framework
    const config = this.configManager.getConfig();
    return config.javascript.framework;
  }

  /**
   * Execute tests based on framework
   */
  private async executeTests(workspacePath: string, framework: string): Promise<TestResult> {
    const startTime = Date.now();

    let command: string;
    let args: string[];

    switch (framework) {
      case 'jest':
        command = 'npx';
        args = ['jest', '--coverage', '--json', '--testLocationInResults'];
        break;

      case 'vitest':
        command = 'npx';
        args = ['vitest', 'run', '--coverage', '--reporter=json'];
        break;

      case 'mocha':
        command = 'npx';
        args = ['mocha', '--reporter', 'json'];
        break;

      case 'pytest':
        command = 'pytest';
        args = ['--cov', '--json-report', '--json-report-file=test-report.json'];
        break;

      case 'unittest':
        command = 'python';
        args = ['-m', 'unittest', 'discover', '-v'];
        break;

      case 'junit5':
      case 'junit4':
        command = 'mvn';
        args = ['test'];
        break;

      default:
        throw new Error(`Unsupported framework: ${framework}`);
    }

    // Execute command
    const output = await this.executeCommand(command, args, workspacePath);
    const duration = Date.now() - startTime;

    // Parse results
    const result = this.parseTestOutput(output, framework);
    result.duration = duration;
    result.framework = framework;

    return result;
  }

  /**
   * Execute shell command
   */
  private executeCommand(command: string, args: string[], cwd: string): Promise<string> {
    return new Promise((resolve, reject) => {
      let stdout = '';
      let stderr = '';

      const process = spawn(command, args, {
        cwd,
        shell: true,
      });

      process.stdout.on('data', (data) => {
        stdout += data.toString();
      });

      process.stderr.on('data', (data) => {
        stderr += data.toString();
      });

      process.on('close', (code) => {
        // Some test frameworks exit with non-zero even when tests run
        // We'll parse the output regardless
        resolve(stdout + stderr);
      });

      process.on('error', (error) => {
        reject(error);
      });
    });
  }

  /**
   * Parse test output based on framework
   */
  private parseTestOutput(output: string, framework: string): TestResult {
    const result: TestResult = {
      framework,
      passed: 0,
      failed: 0,
      skipped: 0,
      total: 0,
      duration: 0,
      failures: [],
    };

    try {
      if (framework === 'jest' || framework === 'vitest') {
        const jsonMatch = output.match(/\{[\s\S]*"numTotalTests"[\s\S]*\}/);
        if (jsonMatch) {
          const json = JSON.parse(jsonMatch[0]);
          result.passed = json.numPassedTests || 0;
          result.failed = json.numFailedTests || 0;
          result.skipped = json.numPendingTests || 0;
          result.total = json.numTotalTests || 0;

          if (json.testResults) {
            for (const testFile of json.testResults) {
              for (const testResult of testFile.assertionResults || []) {
                if (testResult.status === 'failed') {
                  result.failures.push({
                    testName: testResult.title || testResult.fullName,
                    message: testResult.failureMessages?.[0] || 'Test failed',
                  });
                }
              }
            }
          }
        }
      } else if (framework === 'mocha') {
        const jsonMatch = output.match(/\{[\s\S]*"stats"[\s\S]*\}/);
        if (jsonMatch) {
          const json = JSON.parse(jsonMatch[0]);
          result.passed = json.stats.passes || 0;
          result.failed = json.stats.failures || 0;
          result.skipped = json.stats.pending || 0;
          result.total = json.stats.tests || 0;
        }
      } else if (framework === 'pytest') {
        // Parse pytest output
        const passedMatch = output.match(/(\d+) passed/);
        const failedMatch = output.match(/(\d+) failed/);
        const skippedMatch = output.match(/(\d+) skipped/);

        result.passed = passedMatch ? parseInt(passedMatch[1]) : 0;
        result.failed = failedMatch ? parseInt(failedMatch[1]) : 0;
        result.skipped = skippedMatch ? parseInt(skippedMatch[1]) : 0;
        result.total = result.passed + result.failed + result.skipped;
      } else if (framework === 'unittest') {
        // Parse unittest output
        const ranMatch = output.match(/Ran (\d+) test/);
        const failedMatch = output.match(/FAILED \(failures=(\d+)/);

        if (ranMatch) {
          result.total = parseInt(ranMatch[1]);
          result.failed = failedMatch ? parseInt(failedMatch[1]) : 0;
          result.passed = result.total - result.failed;
        }
      } else if (framework.includes('junit')) {
        // Parse Maven test output
        const passedMatch = output.match(/Tests run: (\d+), Failures: (\d+), Errors: (\d+), Skipped: (\d+)/);
        
        if (passedMatch) {
          result.total = parseInt(passedMatch[1]);
          result.failed = parseInt(passedMatch[2]) + parseInt(passedMatch[3]);
          result.skipped = parseInt(passedMatch[4]);
          result.passed = result.total - result.failed - result.skipped;
        }
      }
    } catch (error) {
      console.error('Error parsing test output:', error);
    }

    return result;
  }
}
