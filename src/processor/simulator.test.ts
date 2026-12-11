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

  it("rejects incomplete instructions", () => {
    expect(validateInstruction({ opcode: "ADD", rd: "x3", rs1: "x1" })).toContain("requires");
  });

  it("rejects invalid registers and malformed data entries", () => {
    expect(validateInstruction({ opcode: "ADD", rd: "r3", rs1: "x1", rs2: "x2" })).toContain("not a valid register");
    expect(validateRegisterValues("x1=ten")).toContain("format");
    expect(validateMemoryValues("100=42, 100=17")).toContain("duplicate");
  });
});
