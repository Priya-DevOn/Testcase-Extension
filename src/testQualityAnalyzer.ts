/**
 * Test Quality Analyzer
 * Evaluates test code quality and provides metrics
 */

export interface TestQualityMetrics {
  overallScore: number; // 0-100
  coverage: TestCoverageQuality;
  maintainability: TestMaintainability;
  effectiveness: TestEffectiveness;
  recommendations: string[];
}

export interface TestCoverageQuality {
  score: number;
  hasHappyPath: boolean;
  hasEdgeCases: boolean;
  hasErrorHandling: boolean;
  hasSecurityTests: boolean;
  hasBoundaryTests: boolean;
  missingAreas: string[];
}

export interface TestMaintainability {
  score: number;
  hasDescriptiveNames: boolean;
  followsAAAPattern: boolean;
  hasSetupTeardown: boolean;
  usesProperMocks: boolean;
  hasCodeDuplication: boolean;
  averageTestLength: number;
  issues: string[];
}

export interface TestEffectiveness {
  score: number;
  hasSpecificAssertions: boolean;
  testsIndependence: boolean;
  estimatedMutationScore: number;
  flakinesRisk: 'low' | 'medium' | 'high';
  performanceImpact: 'fast' | 'medium' | 'slow';
  issues: string[];
}

export class TestQualityAnalyzer {
  /**
   * Analyze test code quality
   */
  analyzeTestQuality(testCode: string, framework: string): TestQualityMetrics {
    const coverage = this.analyzeCoverage(testCode);
    const maintainability = this.analyzeMaintainability(testCode, framework);
    const effectiveness = this.analyzeEffectiveness(testCode, framework);

    // Calculate overall score (weighted average)
    const overallScore = Math.round(
      coverage.score * 0.4 +
      maintainability.score * 0.3 +
      effectiveness.score * 0.3
    );

    const recommendations = this.generateRecommendations(coverage, maintainability, effectiveness);

    return {
      overallScore,
      coverage,
      maintainability,
      effectiveness,
      recommendations,
    };
  }

  /**
   * Analyze test coverage quality
   */
  private analyzeCoverage(testCode: string): TestCoverageQuality {
    let score = 0;
    const missingAreas: string[] = [];

    // Happy path tests
    const hasHappyPath = testCode.match(/should.*success|should.*return|should.*create/i) !== null;
    if (hasHappyPath) {
      score += 20;
    } else {
      missingAreas.push('Happy path scenarios');
    }

    // Edge cases
    const hasEdgeCases = testCode.match(/empty|null|undefined|zero|max|min|boundary|edge/i) !== null;
    if (hasEdgeCases) {
      score += 20;
    } else {
      missingAreas.push('Edge cases (null, empty, boundaries)');
    }

    // Error handling
    const hasErrorHandling = testCode.match(/should.*throw|should.*error|should.*fail|toThrow|assertRaises|assertThrows/i) !== null;
    if (hasErrorHandling) {
      score += 20;
    } else {
      missingAreas.push('Error handling tests');
    }

    // Security tests
    const hasSecurityTests = testCode.match(/injection|xss|csrf|auth|permission|sanitize|escape|malicious/i) !== null;
    if (hasSecurityTests) {
      score += 20;
    } else {
      missingAreas.push('Security tests');
    }

    // Boundary tests
    const hasBoundaryTests = testCode.match(/\b(0|1|-1|MAX|MIN|first|last|overflow|underflow)\b/) !== null;
    if (hasBoundaryTests) {
      score += 20;
    } else {
      missingAreas.push('Boundary value tests');
    }

    return {
      score,
      hasHappyPath,
      hasEdgeCases,
      hasErrorHandling,
      hasSecurityTests,
      hasBoundaryTests,
      missingAreas,
    };
  }

  /**
   * Analyze test maintainability
   */
  private analyzeMaintainability(testCode: string, framework: string): TestMaintainability {
    let score = 100;
    const issues: string[] = [];

    // Descriptive test names
    const testNameRegex = /(?:it|test|def test_)\s*\(\s*['"`]([^'"`]+)['"`]/g;
    const testNames = [];
    let match;
    while ((match = testNameRegex.exec(testCode)) !== null) {
      testNames.push(match[1]);
    }

    const hasDescriptiveNames = testNames.every(name => 
      name.length > 20 && 
      (name.includes('should') || name.includes('when') || name.includes('_'))
    );

    if (!hasDescriptiveNames) {
      score -= 15;
      issues.push('Use more descriptive test names (e.g., "should_X_when_Y")');
    }

    // AAA Pattern (Arrange-Act-Assert)
    const followsAAAPattern = testCode.match(/\/\/\s*(Arrange|Act|Assert)/i) !== null ||
                              testCode.match(/# (Arrange|Act|Assert)/i) !== null;
    if (!followsAAAPattern) {
      score -= 10;
      issues.push('Consider using AAA (Arrange-Act-Assert) pattern with comments');
    }

    // Setup/Teardown
    const hasSetupTeardown = testCode.match(/beforeEach|afterEach|setUp|tearDown|@BeforeEach|@AfterEach/) !== null;
    if (!hasSetupTeardown && testCode.split('\n').length > 100) {
      score -= 10;
      issues.push('Consider using setup/teardown for test initialization');
    }

    // Proper mocks
    const hasMocks = testCode.match(/mock|stub|spy|jest\.fn|sinon\.|@Mock/i) !== null;
    const usesProperMocks = hasMocks ? 
      testCode.match(/\.mockReturnValue|\.returns|when\(.*\)\.thenReturn/) !== null : true;
    
    if (hasMocks && !usesProperMocks) {
      score -= 15;
      issues.push('Mocks should return values or specify behavior');
    }

    // Code duplication
    const lines = testCode.split('\n');
    const duplicateLines = this.findDuplicateCode(lines);
    const hasCodeDuplication = duplicateLines.length > 3;
    
    if (hasCodeDuplication) {
      score -= 15;
      issues.push('Extract duplicated setup code into helper functions or beforeEach');
    }

    // Average test length
    const testBodies = testCode.split(/(?:it|test|def test_)\s*\(/);
    const avgLength = testBodies.reduce((sum, body) => {
      const lines = body.split('\n').filter(l => l.trim() && !l.trim().startsWith('//')).length;
      return sum + lines;
    }, 0) / Math.max(testBodies.length - 1, 1);

    const averageTestLength = Math.round(avgLength);
    
    if (averageTestLength > 30) {
      score -= 10;
      issues.push('Tests are too long (>30 lines). Break into smaller tests');
    }

    return {
      score: Math.max(0, score),
      hasDescriptiveNames,
      followsAAAPattern,
      hasSetupTeardown,
      usesProperMocks,
      hasCodeDuplication,
      averageTestLength,
      issues,
    };
  }

  /**
   * Analyze test effectiveness
   */
  private analyzeEffectiveness(testCode: string, framework: string): TestEffectiveness {
    let score = 100;
    const issues: string[] = [];

    // Specific assertions
    const specificAssertions = testCode.match(/toEqual|toBe|toContain|toHaveBeenCalledWith|assertEqual|assertEquals|assertThat/g);
    const genericAssertions = testCode.match(/toBeTruthy|toBeFalsy|assertTrue|assertFalse/g);
    
    const hasSpecificAssertions = !!(specificAssertions && 
      (!genericAssertions || specificAssertions.length > genericAssertions.length));

    if (!hasSpecificAssertions) {
      score -= 20;
      issues.push('Use specific assertions (toEqual, toContain) instead of generic (toBeTruthy)');
    }

    // Test independence (no shared state)
    const hasSharedState = testCode.match(/let \w+;[\s\S]{0,100}beforeEach/) !== null ||
                           testCode.match(/this\.\w+\s*=[\s\S]{100,}/) !== null;
    
    const testsIndependence = !hasSharedState;
    if (!testsIndependence) {
      score -= 15;
      issues.push('Tests may have shared state. Ensure each test is independent');
    }

    // Estimated mutation score (based on assertion quality)
    const assertionCount = (testCode.match(/expect|assert/g) || []).length;
    const testCount = (testCode.match(/it\(|test\(|def test_/g) || []).length;
    const assertionsPerTest = testCount > 0 ? assertionCount / testCount : 0;
    
    let estimatedMutationScore = 50;
    if (assertionsPerTest >= 3) estimatedMutationScore += 30;
    else if (assertionsPerTest >= 2) estimatedMutationScore += 20;
    else if (assertionsPerTest >= 1) estimatedMutationScore += 10;

    if (testCode.match(/toHaveBeenCalled/)) estimatedMutationScore += 10;
    if (testCode.match(/toThrow/)) estimatedMutationScore += 10;

    estimatedMutationScore = Math.min(100, estimatedMutationScore);

    if (estimatedMutationScore < 70) {
      score -= 15;
      issues.push('Add more assertions to catch mutations (aim for 3+ per test)');
    }

    // Flakiness risk
    let flakinesRisk: 'low' | 'medium' | 'high' = 'low';
    
    if (testCode.match(/setTimeout|sleep|delay|waitFor/)) {
      flakinesRisk = 'high';
      score -= 20;
      issues.push('Avoid time-based waits. Use explicit synchronization');
    } else if (testCode.match(/random|Math\.random|Date\.now/)) {
      flakinesRisk = 'medium';
      score -= 10;
      issues.push('Avoid random values in tests. Use fixed test data');
    }

    // Performance impact
    let performanceImpact: 'fast' | 'medium' | 'slow' = 'fast';
    
    if (testCode.match(/http|fetch|axios|request/i) && !testCode.match(/mock|stub/i)) {
      performanceImpact = 'slow';
      score -= 15;
      issues.push('Mock HTTP requests to keep tests fast');
    } else if (testCode.match(/database|db|connection|query/) && !testCode.match(/mock|stub/i)) {
      performanceImpact = 'slow';
      score -= 15;
      issues.push('Use in-memory database or mocks for fast tests');
    }

    return {
      score: Math.max(0, score),
      hasSpecificAssertions,
      testsIndependence,
      estimatedMutationScore,
      flakinesRisk,
      performanceImpact,
      issues,
    };
  }

  /**
   * Find duplicate code in test
   */
  private findDuplicateCode(lines: string[]): string[] {
    const duplicates: string[] = [];
    const seen = new Map<string, number>();

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.length < 20) continue;
      
      const count = seen.get(trimmed) || 0;
      seen.set(trimmed, count + 1);
      
      if (count === 2) {
        duplicates.push(trimmed);
      }
    }

    return duplicates;
  }

  /**
   * Generate recommendations based on analysis
   */
  private generateRecommendations(
    coverage: TestCoverageQuality,
    maintainability: TestMaintainability,
    effectiveness: TestEffectiveness
  ): string[] {
    const recommendations: string[] = [];

    // Coverage recommendations
    if (coverage.score < 80) {
      recommendations.push(`🎯 Coverage: Add tests for ${coverage.missingAreas.join(', ')}`);
    }

    // Maintainability recommendations
    if (maintainability.issues.length > 0) {
      recommendations.push(`🔧 Maintainability: ${maintainability.issues[0]}`);
    }

    // Effectiveness recommendations
    if (effectiveness.issues.length > 0) {
      recommendations.push(`⚡ Effectiveness: ${effectiveness.issues[0]}`);
    }

    // Specific advice based on scores
    if (effectiveness.estimatedMutationScore < 70) {
      recommendations.push('🧬 Add assertions for boundary conditions and return values');
    }

    if (effectiveness.flakinesRisk === 'high') {
      recommendations.push('⚠️ High flakiness risk: Remove time-based dependencies');
    }

    if (effectiveness.performanceImpact === 'slow') {
      recommendations.push('🚀 Performance: Mock external dependencies for faster tests');
    }

    return recommendations;
  }

  /**
   * Generate quality report as markdown
   */
  generateQualityReport(metrics: TestQualityMetrics): string {
    let report = '# Test Quality Report\n\n';

    // Overall score with emoji
    const scoreEmoji = metrics.overallScore >= 90 ? '🌟' : 
                       metrics.overallScore >= 75 ? '✅' :
                       metrics.overallScore >= 60 ? '⚠️' : '❌';
    
    report += `## Overall Quality Score: ${scoreEmoji} ${metrics.overallScore}/100\n\n`;

    // Coverage
    report += `### Test Coverage Quality (${metrics.coverage.score}/100)\n`;
    report += `- ✅ Happy Path Tests: ${metrics.coverage.hasHappyPath ? 'Yes' : 'No'}\n`;
    report += `- ✅ Edge Cases: ${metrics.coverage.hasEdgeCases ? 'Yes' : 'No'}\n`;
    report += `- ✅ Error Handling: ${metrics.coverage.hasErrorHandling ? 'Yes' : 'No'}\n`;
    report += `- ✅ Security Tests: ${metrics.coverage.hasSecurityTests ? 'Yes' : 'No'}\n`;
    report += `- ✅ Boundary Tests: ${metrics.coverage.hasBoundaryTests ? 'Yes' : 'No'}\n\n`;

    // Maintainability
    report += `### Maintainability (${metrics.maintainability.score}/100)\n`;
    report += `- Average Test Length: ${metrics.maintainability.averageTestLength} lines\n`;
    report += `- Code Duplication: ${metrics.maintainability.hasCodeDuplication ? 'Detected' : 'None'}\n`;
    report += `- AAA Pattern: ${metrics.maintainability.followsAAAPattern ? 'Yes' : 'No'}\n\n`;

    // Effectiveness
    report += `### Effectiveness (${metrics.effectiveness.score}/100)\n`;
    report += `- Estimated Mutation Score: ${metrics.effectiveness.estimatedMutationScore}%\n`;
    report += `- Flakiness Risk: ${metrics.effectiveness.flakinesRisk}\n`;
    report += `- Performance Impact: ${metrics.effectiveness.performanceImpact}\n\n`;

    // Recommendations
    if (metrics.recommendations.length > 0) {
      report += `### Recommendations\n`;
      metrics.recommendations.forEach(rec => {
        report += `${rec}\n`;
      });
    }

    return report;
  }
}
