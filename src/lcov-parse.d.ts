declare module 'lcov-parse' {
  export interface LcovLine {
    line: number;
    hit: number;
  }

  export interface LcovBranch {
    line: number;
    block: number;
    branch: number;
    taken: number;
  }

  export interface LcovFunction {
    name: string;
    line: number;
    hit: number;
  }

  export interface LcovFile {
    file: string;
    lines: {
      found: number;
      hit: number;
      details: LcovLine[];
    };
    functions: {
      found: number;
      hit: number;
      details: LcovFunction[];
    };
    branches: {
      found: number;
      hit: number;
      details: LcovBranch[];
    };
  }

  function parse(
    file: string,
    callback: (err: Error | null, data: LcovFile[]) => void
  ): void;

  export = parse;
}
