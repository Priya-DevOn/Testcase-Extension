/**
 * SmartTestGen - AI-Powered Test Generation & Coverage Manager
 * Main extension entry point
 */

import * as vscode from 'vscode';
import { TestGenerator } from './testGenerator';
import { TestRunner } from './testRunner';
import { CoverageParser } from './coverageParser';
import { DashboardWebview } from './dashboardWebview';
import { ConfigurationManager } from './configurationManager';
import { CoverageViewProvider } from './views/coverageViewProvider';
import { SuggestionsViewProvider } from './views/suggestionsViewProvider';
import { GraphVisualizationWebview } from './graphVisualizationWebview';

let testGenerator: TestGenerator;
let testRunner: TestRunner;
let coverageParser: CoverageParser;
let dashboardWebview: DashboardWebview;
let configManager: ConfigurationManager;
let coverageViewProvider: CoverageViewProvider;
let suggestionsViewProvider: SuggestionsViewProvider;
let graphVisualization: GraphVisualizationWebview;
let statusBarItem: vscode.StatusBarItem;

/**
 * Extension activation
 */
export function activate(context: vscode.ExtensionContext) {
  console.log('SmartTestGen extension is now active!');

  // Initialize components
  configManager = new ConfigurationManager();
  testGenerator = new TestGenerator(configManager, context);
  testRunner = new TestRunner(configManager);
  coverageParser = new CoverageParser(configManager);
  dashboardWebview = new DashboardWebview(context, configManager);
  
  // Initialize views
  coverageViewProvider = new CoverageViewProvider();
  suggestionsViewProvider = new SuggestionsViewProvider();
  graphVisualization = new GraphVisualizationWebview(context, testGenerator.getGraphService());
  
  // Register tree data providers
  vscode.window.registerTreeDataProvider('smarttestgen.coverageView', coverageViewProvider);
  vscode.window.registerTreeDataProvider('smarttestgen.suggestionsView', suggestionsViewProvider);

  // Create status bar item
  statusBarItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
  statusBarItem.text = '$(beaker) SmartTestGen';
  statusBarItem.tooltip = 'Click to open Quality Dashboard';
  statusBarItem.command = 'smarttestgen.openDashboard';
  statusBarItem.show();
  context.subscriptions.push(statusBarItem);

  // Register commands
  registerCommands(context);

  // Listen for configuration changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration(e => {
      if (e.affectsConfiguration('smarttestgen')) {
        configManager.refresh();
        vscode.window.showInformationMessage('SmartTestGen configuration updated');
      }
    })
  );

  // Listen for active editor changes to update coverage decorations
  context.subscriptions.push(
    vscode.window.onDidChangeActiveTextEditor(editor => {
      if (editor && configManager.getConfig().showCoverageInEditor) {
        coverageParser.updateCoverageDecorations(editor);
      }
    })
  );
}

/**
 * Register all extension commands
 */
function registerCommands(context: vscode.ExtensionContext) {
  // Generate Tests Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.generateTests', async () => {
      await handleGenerateTests(false);
    })
  );

  // Generate Tests for Current File (Context Menu)
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.generateTestsForFile', async (uri: vscode.Uri) => {
      await handleGenerateTests(false, uri);
    })
  );

  // Run All Tests Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.runTests', async () => {
      await handleRunTests();
    })
  );

  // View Coverage Report Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.viewCoverage', async () => {
      await handleViewCoverage();
    })
  );

  // Open Quality Dashboard Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.openDashboard', async () => {
      await handleOpenDashboard();
    })
  );

  // Generate Missing Tests Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.generateMissingTests', async () => {
      await handleGenerateTests(true);
    })
  );

  // Refresh Coverage Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.refreshCoverage', async () => {
      await handleRefreshCoverage();
    })
  );

  // Show Knowledge Graph Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.showGraph', async () => {
      await handleShowGraph();
    })
  );

  // Identify Blind Spots Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.identifyBlindSpots', async () => {
      await handleIdentifyBlindSpots();
    })
  );

  // Generate Regression Plan Command
  context.subscriptions.push(
    vscode.commands.registerCommand('smarttestgen.generateRegressionPlan', async () => {
      await handleGenerateRegressionPlan();
    })
  );
}

/**
 * Handle test generation
 */
async function handleGenerateTests(missingOnly: boolean, uri?: vscode.Uri) {
  try {
    const editor = vscode.window.activeTextEditor;
    if (!editor && !uri) {
      vscode.window.showErrorMessage('No active file. Please open a file to generate tests.');
      return;
    }

    const document = uri ? await vscode.workspace.openTextDocument(uri) : editor!.document;
    const language = getLanguageFromDocument(document);

    if (!language) {
      vscode.window.showErrorMessage(
        'Unsupported language. SmartTestGen supports JavaScript, TypeScript, Python, and Java.'
      );
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: missingOnly ? 'Generating missing tests...' : 'Generating tests...',
        cancellable: false,
      },
      async (progress) => {
        progress.report({ increment: 0 });

        const selectedText = editor?.selection && !editor.selection.isEmpty
          ? editor.document.getText(editor.selection)
          : undefined;

        progress.report({ increment: 30, message: 'Analyzing code...' });

        const result = await testGenerator.generateTests({
          filePath: document.uri.fsPath,
          language,
          sourceCode: document.getText(),
          selectedCode: selectedText,
        }, missingOnly);

        progress.report({ increment: 60, message: 'Writing test file...' });

        if (result) {
          const testFilePath = await testGenerator.saveTestFile(result, document.uri.fsPath);
          
          progress.report({ increment: 100, message: 'Done!' });

          const openFile = await vscode.window.showInformationMessage(
            `Generated ${result.testCount} test(s) using ${result.framework}`,
            'Open Test File',
            'Run Tests'
          );

          if (openFile === 'Open Test File') {
            const doc = await vscode.workspace.openTextDocument(testFilePath);
            await vscode.window.showTextDocument(doc);
          } else if (openFile === 'Run Tests') {
            await handleRunTests();
          }

          // Auto-run tests if configured
          if (configManager.getConfig().autoRunTests) {
            await handleRunTests();
          }
        }
      }
    );
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to generate tests: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Test generation error:', error);
  }
}

/**
 * Handle test execution
 */
async function handleRunTests() {
  try {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage('No workspace folder open');
      return;
    }

    await vscode.window.withProgress(
      {
        location: vscode.ProgressLocation.Notification,
        title: 'Running tests...',
        cancellable: false,
      },
      async (progress) => {
        progress.report({ increment: 0 });

        const result = await testRunner.runTests(workspaceFolder.uri.fsPath);

        progress.report({ increment: 100, message: 'Tests completed!' });

        // Update status bar
        const icon = result.failed === 0 ? '$(pass-filled)' : '$(error)';
        statusBarItem.text = `${icon} ${result.passed}/${result.total} tests`;
        statusBarItem.backgroundColor = result.failed === 0 
          ? undefined 
          : new vscode.ThemeColor('statusBarItem.errorBackground');

        // Show results
        const message = result.failed === 0
          ? `✅ All ${result.total} tests passed in ${result.duration}ms`
          : `❌ ${result.failed} of ${result.total} tests failed`;

        const action = await vscode.window.showInformationMessage(
          message,
          'View Dashboard',
          'View Coverage'
        );

        if (action === 'View Dashboard') {
          await handleOpenDashboard();
        } else if (action === 'View Coverage') {
          await handleViewCoverage();
        }
      }
    );
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to run tests: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Test execution error:', error);
  }
}

/**
 * Handle coverage report viewing
 */
async function handleViewCoverage() {
  try {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage('No workspace folder open');
      return;
    }

    const coverage = await coverageParser.parseCoverage(workspaceFolder.uri.fsPath);
    
    if (!coverage) {
      const runTests = await vscode.window.showWarningMessage(
        'No coverage data found. Run tests with coverage first.',
        'Run Tests with Coverage'
      );
      
      if (runTests === 'Run Tests with Coverage') {
        await handleRunTests();
      }
      return;
    }

    // Update coverage view
    coverageViewProvider.updateCoverage(coverage);

    // Update status bar
    const coveragePercent = coverage.lines.percentage.toFixed(1);
    const meetsThreshold = coverage.lines.percentage >= configManager.getConfig().coverageThreshold;
    const icon = meetsThreshold ? '$(pass-filled)' : '$(warning)';
    statusBarItem.text = `${icon} Coverage: ${coveragePercent}%`;

    // Generate markdown report
    await coverageParser.generateMarkdownReport(coverage, workspaceFolder.uri.fsPath);

    // Show coverage decorations in active editor
    const editor = vscode.window.activeTextEditor;
    if (editor) {
      await coverageParser.updateCoverageDecorations(editor);
    }

    // Check if suggestions needed
    if (!meetsThreshold) {
      const suggestions = await testGenerator.generateSuggestions(coverage);
      suggestionsViewProvider.updateSuggestions(suggestions);

      const generate = await vscode.window.showWarningMessage(
        `Coverage is ${coveragePercent}%, below threshold of ${configManager.getConfig().coverageThreshold}%`,
        'Generate Missing Tests',
        'View Dashboard'
      );

      if (generate === 'Generate Missing Tests') {
        await handleGenerateTests(true);
      } else if (generate === 'View Dashboard') {
        await handleOpenDashboard();
      }
    } else {
      vscode.window.showInformationMessage(`✅ Coverage: ${coveragePercent}% (meets threshold)`);
    }
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to view coverage: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Coverage viewing error:', error);
  }
}

/**
 * Handle quality dashboard opening
 */
async function handleOpenDashboard() {
  try {
    const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
    if (!workspaceFolder) {
      vscode.window.showErrorMessage('No workspace folder open');
      return;
    }

    // Gather metrics
    const coverage = await coverageParser.parseCoverage(workspaceFolder.uri.fsPath);
    const testResult = await testRunner.getLastTestResult();

    if (!coverage && !testResult) {
      const runTests = await vscode.window.showWarningMessage(
        'No test or coverage data available. Run tests first.',
        'Run Tests'
      );
      
      if (runTests === 'Run Tests') {
        await handleRunTests();
      }
      return;
    }

    // Show dashboard
    await dashboardWebview.show({ coverage, testResults: testResult });
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to open dashboard: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Dashboard error:', error);
  }
}

/**
 * Handle coverage refresh
 */
async function handleRefreshCoverage() {
  await handleViewCoverage();
}

/**
 * Handle knowledge graph visualization
 */
async function handleShowGraph() {
  try {
    graphVisualization.show();
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to show knowledge graph: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Graph visualization error:', error);
  }
}

/**
 * Handle blind spot identification
 */
async function handleIdentifyBlindSpots() {
  try {
    const graphService = testGenerator.getGraphService();
    const blindSpots = graphService.identifyBlindSpots();

    if (blindSpots.length === 0) {
      vscode.window.showInformationMessage('🎉 No blind spots detected! Your test coverage is comprehensive.');
      return;
    }

    // Show quick pick with blind spots
    const items = blindSpots.map(spot => ({
      label: `$(warning) ${spot.nodeName}`,
      description: `${spot.severity.toUpperCase()}`,
      detail: `${spot.reason} - ${spot.suggestedTests.join(', ')}`,
      spot,
    }));

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: `Found ${blindSpots.length} blind spot(s). Select one to generate tests`,
      matchOnDescription: true,
      matchOnDetail: true,
    });

    if (selected) {
      const openFile = await vscode.window.showInformationMessage(
        `Generate tests for ${selected.spot.nodeName}?`,
        'Generate Tests',
        'Open File',
        'View Graph'
      );

      if (openFile === 'Generate Tests') {
        const doc = await vscode.workspace.openTextDocument(selected.spot.filePath);
        await vscode.window.showTextDocument(doc);
        await handleGenerateTests(false);
      } else if (openFile === 'Open File') {
        const doc = await vscode.workspace.openTextDocument(selected.spot.filePath);
        await vscode.window.showTextDocument(doc);
      } else if (openFile === 'View Graph') {
        await handleShowGraph();
      }
    }

    // Also show in dashboard
    vscode.window.showInformationMessage(
      `Found ${blindSpots.length} blind spot(s): ${blindSpots.filter(b => b.severity === 'critical').length} critical, ${blindSpots.filter(b => b.severity === 'high').length} high priority`
    );
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to identify blind spots: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Blind spots error:', error);
  }
}

/**
 * Handle regression plan generation
 */
async function handleGenerateRegressionPlan() {
  try {
    // Get changed files from Git
    const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
    const git = gitExtension?.getAPI(1);

    if (!git || git.repositories.length === 0) {
      vscode.window.showWarningMessage('No Git repository found. Please initialize Git first.');
      return;
    }

    const repo = git.repositories[0];
    const changes = repo.state.workingTreeChanges;

    if (changes.length === 0) {
      vscode.window.showInformationMessage('No changed files detected in Git.');
      return;
    }

    const changedFiles = changes.map((c: any) => c.uri.fsPath);

    vscode.window.withProgress({
      location: vscode.ProgressLocation.Notification,
      title: 'Generating regression plan...',
      cancellable: false,
    }, async (progress) => {
      progress.report({ increment: 0 });

      const graphService = testGenerator.getGraphService();
      const plan = graphService.generateRegressionPlan(changedFiles);

      progress.report({ increment: 100 });

      // Show results
      const message = `📊 Regression Plan: ${plan.recommendedTests.length} test(s) recommended, ${plan.blindSpots.length} blind spot(s) found, estimated coverage: ${plan.estimatedCoverage.toFixed(1)}%`;

      const action = await vscode.window.showInformationMessage(
        message,
        'View Details',
        'Generate Tests',
        'View Graph'
      );

      if (action === 'View Details') {
        // Show detailed quick pick
        const items = plan.recommendedTests.map(rec => ({
          label: `$(${rec.testType === 'regression' ? 'bug' : rec.testType === 'security' ? 'shield' : 'beaker'}) ${rec.testType.toUpperCase()}`,
          description: `Priority: ${rec.priority}/10`,
          detail: rec.reasoning,
          recommendation: rec,
        }));

        const selected = await vscode.window.showQuickPick(items, {
          placeHolder: 'Select a test to generate',
          matchOnDescription: true,
          matchOnDetail: true,
        });

        if (selected) {
          // Find the node and open file
          const node = plan.affectedNodes.find(n => n.id === selected.recommendation.targetNode);
          if (node) {
            const doc = await vscode.workspace.openTextDocument(node.filePath);
            await vscode.window.showTextDocument(doc);
            await handleGenerateTests(false);
          }
        }
      } else if (action === 'Generate Tests') {
        // Generate tests for top priority items
        for (const rec of plan.recommendedTests.slice(0, 3)) {
          const node = plan.affectedNodes.find(n => n.id === rec.targetNode);
          if (node) {
            const doc = await vscode.workspace.openTextDocument(node.filePath);
            await vscode.window.showTextDocument(doc);
            await handleGenerateTests(false);
          }
        }
      } else if (action === 'View Graph') {
        await handleShowGraph();
      }
    });
  } catch (error) {
    vscode.window.showErrorMessage(`Failed to generate regression plan: ${error instanceof Error ? error.message : 'Unknown error'}`);
    console.error('Regression plan error:', error);
  }
}

/**
 * Get language from document
 */
function getLanguageFromDocument(document: vscode.TextDocument): 'javascript' | 'typescript' | 'python' | 'java' | null {
  const langId = document.languageId;
  
  if (langId === 'javascript' || langId === 'javascriptreact') {
    return 'javascript';
  } else if (langId === 'typescript' || langId === 'typescriptreact') {
    return 'typescript';
  } else if (langId === 'python') {
    return 'python';
  } else if (langId === 'java') {
    return 'java';
  }
  
  return null;
}

/**
 * Extension deactivation
 */
export function deactivate() {
  console.log('SmartTestGen extension is now deactivated');
}
