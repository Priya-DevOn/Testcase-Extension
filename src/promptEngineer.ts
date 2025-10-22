/**
 * Advanced Prompt Engineer
 * Creates sophisticated AI prompts for world-class test generation
 */

import { CodeAnalysis, TestStrategy, EdgeCase } from './codeAnalyzer';
import { SupportedLanguage } from './types';

export interface PromptContext {
  code: string;
  language: SupportedLanguage;
  framework: string;
  analysis: CodeAnalysis;
  fileName: string;
}

export class PromptEngineer {
  /**
   * Generate comprehensive prompt for AI test generation
   */
  generateTestPrompt(context: PromptContext): string {
    const sections = [
      this.generateSystemContext(context),
      this.generateCodeContext(context),
      this.generateAnalysisInsights(context),
      this.generateTestRequirements(context),
      this.generateQualityStandards(context),
      this.generateExamples(context),
    ];

    return sections.filter(s => s).join('\n\n');
  }

  /**
   * Generate system context section
   */
  private generateSystemContext(context: PromptContext): string {
    return `# Test Generation Task

You are an expert software test engineer with deep expertise in:
- Test-Driven Development (TDD)
- Behavior-Driven Development (BDD)
- Property-Based Testing
- Mutation Testing Principles
- Security Testing
- Performance Testing

Your task is to generate COMPREHENSIVE, PRODUCTION-READY test cases for the provided ${context.language} code using the ${context.framework} framework.

## Core Principles
1. **Comprehensive Coverage**: Test all code paths, edge cases, and error scenarios
2. **Meaningful Assertions**: Every test must verify specific, valuable behavior
3. **Maintainability**: Clear test names, well-structured, easy to understand
4. **Independence**: Each test must be isolated and not depend on others
5. **Fast Execution**: Avoid unnecessary delays, use mocks appropriately
6. **Real-World Scenarios**: Test actual usage patterns, not just happy paths`;
  }

  /**
   * Generate code context section
   */
  private generateCodeContext(context: PromptContext): string {
    return `## Code to Test

File: ${context.fileName}
Language: ${context.language}
Framework: ${context.framework}

\`\`\`${context.language}
${context.code}
\`\`\`

## Code Metrics
- Cyclomatic Complexity: ${context.analysis.complexity.cyclomaticComplexity}
- Cognitive Complexity: ${context.analysis.complexity.cognitiveComplexity}
- Lines of Code: ${context.analysis.complexity.linesOfCode}
- Number of Methods: ${context.analysis.complexity.numberOfMethods}
- Max Nesting Depth: ${context.analysis.complexity.maxNestingDepth}
- Number of Branches: ${context.analysis.complexity.numberOfBranches}`;
  }

  /**
   * Generate analysis insights section
   */
  private generateAnalysisInsights(context: PromptContext): string {
    const { analysis } = context;
    let insights = '## Code Analysis Insights\n';

    // Patterns detected
    if (analysis.patterns.length > 0) {
      insights += '\n### Detected Patterns\n';
      analysis.patterns.forEach(pattern => {
        insights += `- **${pattern.type}** (${(pattern.confidence * 100).toFixed(0)}% confidence)\n`;
        insights += `  Testing Approach: ${pattern.testApproach}\n`;
      });
    }

    // Dependencies
    if (analysis.dependencies.length > 0) {
      insights += '\n### Dependencies to Mock\n';
      const mockable = analysis.dependencies.filter(d => d.mockable);
      mockable.forEach(dep => {
        insights += `- \`${dep.name}\` (${dep.type}): ${dep.testingStrategy}\n`;
      });
    }

    // Code smells
    if (analysis.codeSmells.length > 0) {
      insights += '\n### Testability Concerns\n';
      analysis.codeSmells.forEach(smell => {
        if (smell.severity === 'high' || smell.severity === 'medium') {
          insights += `- Line ${smell.line}: ${smell.type} - ${smell.testImpact}\n`;
        }
      });
    }

    // Security concerns
    if (analysis.securityConcerns.length > 0) {
      insights += '\n### Security Testing Requirements\n';
      analysis.securityConcerns.forEach(concern => {
        insights += `- **${concern.type}** (${concern.severity}): ${concern.testApproach}\n`;
      });
    }

    return insights;
  }

  /**
   * Generate test requirements section
   */
  private generateTestRequirements(context: PromptContext): string {
    const { analysis } = context;
    let requirements = '## Test Requirements\n';

    // Test strategies
    requirements += '\n### Required Test Strategies\n';
    analysis.testStrategies.forEach((strategy, index) => {
      requirements += `${index + 1}. **${strategy.name}**: ${strategy.reason}\n`;
      requirements += `   Techniques: ${strategy.techniques.join(', ')}\n`;
    });

    // Edge cases
    if (analysis.edgeCases.length > 0) {
      requirements += '\n### Critical Edge Cases to Test\n';
      analysis.edgeCases.forEach((edgeCase, index) => {
        if (edgeCase.priority <= 2) { // High priority edge cases
          requirements += `${index + 1}. **${edgeCase.scenario}**\n`;
          requirements += `   - Test Inputs: ${edgeCase.inputs.join(', ')}\n`;
          requirements += `   - Expected: ${edgeCase.expectedBehavior}\n`;
        }
      });
    }

    // Error scenarios
    requirements += '\n### Error Handling Tests Required\n';
    requirements += '- Invalid inputs (null, undefined, empty, wrong type)\n';
    requirements += '- Boundary violations (out of range, overflow)\n';
    requirements += '- State errors (invalid state transitions)\n';
    requirements += '- Resource errors (missing dependencies, network failures)\n';

    return requirements;
  }

  /**
   * Generate quality standards section
   */
  private generateQualityStandards(context: PromptContext): string {
    return `## Quality Standards

### Test Structure
Each test MUST follow this structure:

${this.getTestStructureTemplate(context.framework, context.language)}

### Naming Conventions
- Test names must clearly describe the scenario and expected outcome
- Use format: \`test_methodName_scenario_expectedResult\` or \`should_expectedResult_when_scenario\`
- Examples:
  - ✅ \`test_create_throwsError_whenEmailAlreadyExists\`
  - ✅ \`should_returnNull_when_userNotFound\`
  - ❌ \`test1\`, \`testUser\`, \`testCase\`

### Assertion Quality
- Use specific assertions (e.g., \`toEqual\`, \`toThrow\`, \`toHaveBeenCalledWith\`)
- Avoid generic assertions like \`toBeTruthy\` unless appropriate
- Include meaningful failure messages
- Assert on multiple aspects (return value, state changes, side effects)

### Mock Strategy
${this.getMockingGuidelines(context.framework, context.language)}

### Coverage Goals
- Line Coverage: > 95%
- Branch Coverage: > 90%
- Function Coverage: 100%
- Mutation Score: > 80%`;
  }

  /**
   * Generate examples section
   */
  private generateExamples(context: PromptContext): string {
    return `## Expected Output Format

Generate ONLY the test code, properly formatted for ${context.framework}. Include:

1. **Imports/Requires**: All necessary testing libraries and code under test
2. **Test Suite Setup**: Describe blocks with clear organization
3. **Before/After Hooks**: Setup and teardown if needed
4. **Test Cases**: Comprehensive coverage of all scenarios
5. **Helpful Comments**: Brief explanations for complex test logic

${this.getFrameworkExample(context.framework, context.language)}

## Additional Guidelines

### AAA Pattern (Arrange-Act-Assert)
\`\`\`
// Arrange: Set up test data and mocks
const user = { id: 1, name: 'Test' };
const mockRepo = { findById: jest.fn().mockReturnValue(user) };

// Act: Execute the function being tested
const result = service.getUser(1);

// Assert: Verify the expected outcome
expect(result).toEqual(user);
expect(mockRepo.findById).toHaveBeenCalledWith(1);
\`\`\`

### Property-Based Testing (when applicable)
For complex logic with high cyclomatic complexity, include property tests that verify invariants hold for many random inputs.

### Mutation Testing Awareness
Write tests that would catch common mutations:
- Boundary condition changes (< vs <=)
- Logic operator changes (&& vs ||)
- Return value changes
- Conditional negations

NOW GENERATE THE COMPLETE TEST SUITE:`;
  }

  /**
   * Get test structure template for framework
   */
  private getTestStructureTemplate(framework: string, language: SupportedLanguage): string {
    const templates: { [key: string]: string } = {
      jest: `\`\`\`javascript
describe('ClassName or ModuleName', () => {
  // Setup
  beforeEach(() => {
    // Reset mocks, create fresh instances
  });

  describe('methodName', () => {
    it('should expectedBehavior when scenario', () => {
      // Arrange
      const input = setupTestData();
      
      // Act
      const result = methodName(input);
      
      // Assert
      expect(result).toEqual(expected);
    });

    it('should throwError when invalidInput', () => {
      expect(() => methodName(invalid)).toThrow(ErrorType);
    });
  });
});
\`\`\``,
      mocha: `\`\`\`javascript
describe('ClassName', function() {
  beforeEach(function() {
    // Setup
  });

  describe('#methodName', function() {
    it('should expectedBehavior when scenario', function() {
      // Test implementation
    });
  });
});
\`\`\``,
      pytest: `\`\`\`python
class TestClassName:
    def setup_method(self):
        # Setup for each test
        pass

    def test_methodName_expectedBehavior_when_scenario(self):
        # Arrange
        instance = ClassName()
        
        # Act
        result = instance.method_name(input)
        
        # Assert
        assert result == expected
        
    def test_methodName_raises_error_when_invalidInput(self):
        with pytest.raises(ValueError):
            instance.method_name(invalid)
\`\`\``,
      unittest: `\`\`\`python
class TestClassName(unittest.TestCase):
    def setUp(self):
        # Setup before each test
        self.instance = ClassName()

    def test_methodName_expectedBehavior_when_scenario(self):
        result = self.instance.method_name(input)
        self.assertEqual(result, expected)
        
    def test_methodName_raises_error_when_invalidInput(self):
        with self.assertRaises(ValueError):
            self.instance.method_name(invalid)
\`\`\``,
      junit5: `\`\`\`java
class ClassNameTest {
    private ClassName instance;

    @BeforeEach
    void setUp() {
        instance = new ClassName();
    }

    @Test
    @DisplayName("should expectedBehavior when scenario")
    void test_methodName_scenario_expectedResult() {
        // Arrange
        Input input = new Input();
        
        // Act
        Result result = instance.methodName(input);
        
        // Assert
        assertEquals(expected, result);
    }
    
    @Test
    void test_methodName_throwsException_when_invalidInput() {
        assertThrows(IllegalArgumentException.class, 
            () -> instance.methodName(invalid));
    }
}
\`\`\``,
    };

    return templates[framework] || templates['jest'];
  }

  /**
   * Get mocking guidelines for framework
   */
  private getMockingGuidelines(framework: string, language: SupportedLanguage): string {
    const guidelines: { [key: string]: string } = {
      jest: `- Use \`jest.fn()\` for function mocks
- Use \`jest.spyOn()\` to spy on existing methods
- Use \`mockReturnValue\`, \`mockResolvedValue\` for return values
- Verify calls with \`toHaveBeenCalled\`, \`toHaveBeenCalledWith\`
- Clear mocks in \`beforeEach\` with \`jest.clearAllMocks()\``,
      mocha: `- Use \`sinon.stub()\` for stubs
- Use \`sinon.spy()\` for spies
- Restore stubs in \`afterEach\` with \`sinon.restore()\`
- Use Chai assertions with Sinon matchers`,
      pytest: `- Use \`unittest.mock\` or \`pytest-mock\`
- Use \`mocker.patch()\` to mock dependencies
- Use \`mocker.MagicMock()\` for mock objects
- Verify calls with \`assert_called_with\`, \`assert_called_once\``,
      junit5: `- Use Mockito for mocking: \`@Mock\`, \`@InjectMocks\`
- Use \`when(...).thenReturn(...)\` for stubbing
- Verify with \`verify(mock).method(args)\`
- Use \`@ExtendWith(MockitoExtension.class)\` for JUnit 5`,
    };

    return guidelines[framework] || guidelines['jest'];
  }

  /**
   * Get framework-specific example
   */
  private getFrameworkExample(framework: string, language: SupportedLanguage): string {
    return `### Example for ${framework}

Generate tests similar in structure and quality to this example, but tailored to the actual code being tested.`;
  }

  /**
   * Generate prompt for test maintenance/refactoring
   */
  generateMaintenancePrompt(testCode: string, issue: string): string {
    return `# Test Maintenance Task

You are an expert at maintaining and refactoring test code.

## Current Test Code
\`\`\`
${testCode}
\`\`\`

## Issue Detected
${issue}

## Your Task
1. Analyze the test code and identify the root cause
2. Fix the issue while maintaining test coverage
3. Improve test quality and readability
4. Ensure tests follow best practices

## Requirements
- Maintain the same test coverage
- Keep test names descriptive
- Use proper assertions
- Follow the AAA pattern
- Add comments if logic is complex

Generate the FIXED test code:`;
  }

  /**
   * Generate prompt for missing test detection
   */
  generateMissingTestsPrompt(code: string, existingTests: string, coverage: any): string {
    return `# Missing Test Cases Detection

## Production Code
\`\`\`
${code}
\`\`\`

## Existing Tests
\`\`\`
${existingTests}
\`\`\`

## Coverage Report
- Line Coverage: ${coverage.lineCoverage || 'N/A'}%
- Branch Coverage: ${coverage.branchCoverage || 'N/A'}%
- Uncovered Lines: ${coverage.uncoveredLines?.join(', ') || 'N/A'}

## Your Task
Analyze the existing tests and identify:
1. **Untested scenarios**: What behaviors are not covered?
2. **Missing edge cases**: What boundary conditions are not tested?
3. **Uncovered branches**: Which conditional paths are not tested?
4. **Error scenarios**: What error conditions are not tested?

Generate ONLY the missing test cases that would bring coverage to 100% and ensure all scenarios are tested.`;
  }
}
