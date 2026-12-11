export type Opcode = "ADD" | "SUB" | "ADDI" | "LW" | "SW";
export type PipelineStage = "IF" | "ID" | "EX" | "MEM" | "WB";

export type Instruction = {
  opcode: Opcode;
  rd?: string;
  rs1?: string;
  rs2?: string;
  immediate?: number;
};

export type ProcessorState = {
  currentStage: PipelineStage | null;
  completedStages: PipelineStage[];
  registers: Record<string, number>;
  memory: Record<number, number>;
  instruction: Instruction | null;
  aluResult?: number;
  memoryResult?: number;
  writeBackValue?: number;
  error?: string;
};

export const STAGES: PipelineStage[] = ["IF", "ID", "EX", "MEM", "WB"];

export const initialState: ProcessorState = {
  currentStage: null,
  completedStages: [],
  registers: {},
  memory: {},
  instruction: null,
};
