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

The first version supports `ADD`, `SUB`, `ADDI`, `LW`, and `SW`. It intentionally models one instruction at a time and does not yet model hazards, forwarding, stalling, branch prediction, caching, or overlapping instructions.
