type Transpiled = { code: string; error?: undefined } | { error: string };

/**
 * Removes TypeScript syntax so the code can run as JavaScript. Syntax errors are
 * reported, but types are not checked. The compiler is loaded on first use.
 */
export async function transpile(source: string): Promise<Transpiled> {
  let ts: typeof import("typescript");
  try {
    const loaded = await import("typescript");
    ts = loaded.default ?? loaded;
  } catch {
    return { error: "Could not download the TypeScript compiler. Please try again." };
  }

  const output = ts.transpileModule(source, {
    reportDiagnostics: true,
    compilerOptions: {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.ESNext,
    },
  });

  const problem = output.diagnostics?.[0];
  if (problem) {
    const line = problem.file?.getLineAndCharacterOfPosition(problem.start ?? 0).line;
    const message = ts.flattenDiagnosticMessageText(problem.messageText, "\n");
    return {
      error: `SyntaxError: ${message}${line === undefined ? "" : ` (line ${line + 1})`}`,
    };
  }
  return { code: output.outputText };
}
