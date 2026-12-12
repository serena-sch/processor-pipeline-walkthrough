# Processor Pipeline Walkthrough

An educational React and TypeScript simulator that walks one simplified RISC-V-style instruction through the five processor stages: **IF → ID → EX → MEM → WB**.

## Run locally

```bash
npm install
npm run dev
```

## Test and build

```bash
npm test
npm run build
```

The simulator tests are located in `src/processor/simulator.test.ts`. They test the five-stage order, register write-back, negative and zero values, incomplete instructions, invalid register names, malformed register data, and duplicate memory entries. Run `npm test` from the project root to execute them with Vitest.

The test command runs the automated tests once. Use `npm run test:watch` while developing to rerun them automatically after file changes. The production build command, `npm run build`, checks TypeScript and creates the deployable site in `dist/`.

The first version supports `ADD`, `SUB`, `ADDI`, `LW`, and `SW`. It intentionally models one instruction at a time and does not yet model hazards, forwarding, stalling, branch prediction, caching, or overlapping instructions.
