import { initialState, STAGES, type Instruction, type PipelineStage, type ProcessorState } from "../instructionTypes";

export function startSimulation(
  instruction: Instruction,
  registers: Record<string, number>,
  memory: Record<number, number>,
): ProcessorState {
  return { ...initialState, instruction, registers: { ...registers }, memory: { ...memory }, currentStage: "IF" };
}

export function advanceStage(state: ProcessorState): ProcessorState {
  if (!state.instruction || !state.currentStage) return { ...state, error: "Submit an instruction before advancing." };
  if (state.currentStage === "WB") return { ...state, error: "The walkthrough is already complete." };

  const stageIndex = STAGES.indexOf(state.currentStage);
  const nextStage = STAGES[stageIndex + 1];
  const next = { ...state, completedStages: [...state.completedStages, state.currentStage], currentStage: nextStage, error: undefined };
  const instruction = state.instruction;
  const value = (register: string | undefined) => state.registers[register ?? ""] ?? 0;

  if (nextStage === "EX") {
    if (instruction.opcode === "ADD") next.aluResult = value(instruction.rs1) + value(instruction.rs2);
    if (instruction.opcode === "SUB") next.aluResult = value(instruction.rs1) - value(instruction.rs2);
    if (instruction.opcode === "ADDI") next.aluResult = value(instruction.rs1) + (instruction.immediate ?? 0);
    if (instruction.opcode === "LW" || instruction.opcode === "SW") next.aluResult = value(instruction.rs1) + (instruction.immediate ?? 0);
  }
  if (nextStage === "MEM" && instruction.opcode === "LW") next.memoryResult = state.memory[next.aluResult ?? 0] ?? 0;
  if (nextStage === "WB") {
    if (instruction.opcode === "LW") next.writeBackValue = state.memoryResult ?? 0;
    else if (instruction.opcode !== "SW") next.writeBackValue = state.aluResult ?? 0;
    if (instruction.opcode !== "SW" && instruction.rd && next.writeBackValue !== undefined) {
      next.registers = { ...state.registers, [instruction.rd]: next.writeBackValue };
    }
    if (instruction.opcode === "SW") {
      const address = state.aluResult ?? 0;
      next.memory = { ...state.memory, [address]: value(instruction.rs2) };
    }
  }
  return next;
}

export function resetSimulation(): ProcessorState {
  return { ...initialState, registers: {}, memory: {} };
}

export function validateInstruction(instruction: Partial<Instruction>): string | null {
  if (!instruction.opcode) return "Choose an instruction.";
  const registerFields = [instruction.rd, instruction.rs1, instruction.rs2].filter(Boolean) as string[];
  const invalidRegister = registerFields.find((register) => !/^x([0-9]|[12][0-9]|3[01])$/.test(register));
  if (invalidRegister) return `${invalidRegister} is not a valid register. Use a register from x0 through x31, such as x1.`;
  if (instruction.immediate !== undefined && !Number.isInteger(instruction.immediate)) return "The immediate or memory offset must be a whole number.";
  if (instruction.opcode === "ADD" || instruction.opcode === "SUB") {
    if (!instruction.rd || !instruction.rs1 || !instruction.rs2) return `${instruction.opcode} requires a destination and two source registers.`;
  }
  if (instruction.opcode === "ADDI" || instruction.opcode === "LW") {
    if (!instruction.rd || !instruction.rs1 || instruction.immediate === undefined) return `${instruction.opcode} requires a destination, source register, and immediate value.`;
  }
  if (instruction.opcode === "SW") {
    if (!instruction.rs2 || !instruction.rs1 || instruction.immediate === undefined) return "SW requires a value register, base register, and offset.";
  }
  return null;
}

function validateAssignments(input: string, label: string, keyPattern: RegExp): string | null {
  if (!input.trim()) return null;
  const entries = input.split(",").map((entry) => entry.trim());
  for (const entry of entries) {
    if (!entry) return `${label} contains an empty entry. Separate entries with commas, for example x1=10, x2=5.`;
    const match = entry.match(/^([^=]+)=(-?\d+)$/);
    if (!match || !keyPattern.test(match[1].trim())) {
      return `${label} must use the format key=value with whole numbers, for example ${label === "Registers" ? "x1=10, x2=5" : "100=42, 104=17"}.`;
    }
  }
  const keys = entries.map((entry) => entry.split("=")[0].trim());
  if (new Set(keys).size !== keys.length) return `${label} contains a duplicate entry. Each key should appear only once.`;
  return null;
}

export function validateRegisterValues(input: string): string | null {
  return validateAssignments(input, "Registers", /^x([0-9]|[12][0-9]|3[01])$/);
}

export function validateMemoryValues(input: string): string | null {
  return validateAssignments(input, "Memory", /^\d+$/);
}
