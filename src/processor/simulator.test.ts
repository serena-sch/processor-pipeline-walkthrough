import { describe, expect, it } from "vitest";
import { advanceStage, startSimulation, validateInstruction, validateMemoryValues, validateRegisterValues } from "./simulator";

describe("processor simulator", () => {
  it("walks ADD through the five stages and writes the result", () => {
    let state = startSimulation({ opcode: "ADD", rd: "x3", rs1: "x1", rs2: "x2" }, { x1: 10, x2: 5 }, {});
    expect(state.currentStage).toBe("IF");
    for (let i = 0; i < 4; i += 1) state = advanceStage(state);
    expect(state.currentStage).toBe("WB");
    expect(state.registers.x3).toBe(15);
  });

  it("accepts zero and negative immediate values", () => {
    expect(validateInstruction({ opcode: "ADDI", rd: "x3", rs1: "x1", immediate: -2 })).toBeNull();
  });

  it("computes SUB and ADDI results, including zero", () => {
    let subState = startSimulation({ opcode: "SUB", rd: "x3", rs1: "x1", rs2: "x2" }, { x1: 5, x2: 5 }, {});
    for (let i = 0; i < 4; i += 1) subState = advanceStage(subState);
    expect(subState.registers.x3).toBe(0);

    let addiState = startSimulation({ opcode: "ADDI", rd: "x3", rs1: "x1", immediate: -2 }, { x1: 10 }, {});
    for (let i = 0; i < 4; i += 1) addiState = advanceStage(addiState);
    expect(addiState.registers.x3).toBe(8);
  });

  it("loads from and stores to memory", () => {
    let loadState = startSimulation({ opcode: "LW", rd: "x3", rs1: "x1", immediate: 4 }, { x1: 100 }, { 104: 17 });
    for (let i = 0; i < 4; i += 1) loadState = advanceStage(loadState);
    expect(loadState.registers.x3).toBe(17);

    let storeState = startSimulation({ opcode: "SW", rs1: "x1", rs2: "x2", immediate: 4 }, { x1: 100, x2: 9 }, {});
    for (let i = 0; i < 4; i += 1) storeState = advanceStage(storeState);
    expect(storeState.memory[104]).toBe(9);
  });

  it("rejects incomplete instructions", () => {
    expect(validateInstruction({ opcode: "ADD", rd: "x3", rs1: "x1" })).toContain("requires");
  });

  it("rejects invalid registers and malformed data entries", () => {
    expect(validateInstruction({ opcode: "ADD", rd: "r3", rs1: "x1", rs2: "x2" })).toContain("not a valid register");
    expect(validateRegisterValues("x1=ten")).toContain("format");
    expect(validateMemoryValues("100=42, 100=17")).toContain("duplicate");
  });
});
