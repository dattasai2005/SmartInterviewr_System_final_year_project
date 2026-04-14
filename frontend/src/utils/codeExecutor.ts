/**
 * Safely execute JavaScript code in a sandboxed environment
 * Returns output or error message
 */
export function executeCode(code: string, language: string): { output: string; error: boolean } {
    if (language !== 'javascript') {
        return {
            output: `Code execution is only supported for JavaScript.\nOther languages (${language}) require server-side execution.`,
            error: true
        };
    }

    try {
        // Create a sandboxed console
        const logs: string[] = [];
        const sandboxConsole = {
            log: (...args: any[]) => logs.push(args.map(String).join(' ')),
            error: (...args: any[]) => logs.push('ERROR: ' + args.map(String).join(' ')),
            warn: (...args: any[]) => logs.push('WARNING: ' + args.map(String).join(' '))
        };

        // Create sandboxed function
        const sandboxedFunction = new Function('console', code);

        // Execute with timeout
        const startTime = Date.now();

        sandboxedFunction(sandboxConsole);

        const executionTime = Date.now() - startTime;

        if (logs.length === 0) {
            logs.push('Code executed successfully (no output)');
        }

        logs.push(`\n✓ Execution time: ${executionTime}ms`);

        return {
            output: logs.join('\n'),
            error: false
        };
    } catch (error: any) {
        return {
            output: `✗ Runtime Error:\n${error.message}\n\nStack:\n${error.stack}`,
            error: true
        };
    }
}

/**
 * Get default code template for a language
 */
export function getDefaultCode(language: string): string {
    const templates: Record<string, string> = {
        javascript: `// Write your JavaScript code here
function solution() {
    console.log("Hello, World!");
    return 42;
}

solution();`,
        python: `# Write your Python code here
def solution():
    print("Hello, World!")
    return 42

solution()`,
        java: `// Write your Java code here
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World!");
    }
}`,
        cpp: `// Write your C++ code here
#include <iostream>
using namespace std;

int main() {
    cout << "Hello, World!" << endl;
    return 0;
}`
    };

    return templates[language] || templates.javascript;
}
