import { useState, type ChangeEvent, type FormEvent } from "react";
import { STAGES, initialState, type Instruction, type Opcode, type ProcessorState } from "./instructionTypes";
import { advanceStage, startSimulation, validateInstruction, validateMemoryValues, validateRegisterValues } from "./processor/simulator";
import catImage from "./assets/smallcat.webp";
import "./styles.css";

const defaultRegisters = "x1=10, x2=5, x3=0";
const defaultMemory = "100=42, 104=17";

function parseValues(input: string): Record<string, number> {
  return Object.fromEntries(input.split(",").map((part: string) => part.trim().split("=")).filter(([key, value]) => key && value !== undefined).map(([key, value]) => [key.trim(), Number(value)]));
}

function formatInstruction(instruction: Instruction): string {
  if (instruction.opcode === "ADD" || instruction.opcode === "SUB") return `${instruction.opcode} ${instruction.rd}, ${instruction.rs1}, ${instruction.rs2}`;
  if (instruction.opcode === "ADDI") return `${instruction.opcode} ${instruction.rd}, ${instruction.rs1}, ${instruction.immediate}`;
  return `${instruction.opcode} ${instruction.rd ?? instruction.rs2}, ${instruction.immediate}(${instruction.rs1})`;
}

function StateValues({ title, values, numericKeys = false }: { title: string; values: Record<string, number>; numericKeys?: boolean }) {
  const entries = Object.entries(values).sort(([first], [second]) => numericKeys ? Number(first) - Number(second) : first.localeCompare(second));
  return <div className="state-section"><h4>{title}</h4>{entries.length > 0 ? <div className="state-grid">{entries.map(([key, value]) => <div className="state-value" key={key}><span>{key}</span><strong>{value}</strong></div>)}</div> : <p className="empty-state">No values provided.</p>}</div>;
}

export default function App() {
  const [opcode, setOpcode] = useState<Opcode>("ADD");
  const [rd, setRd] = useState("x3");
  const [rs1, setRs1] = useState("x1");
  const [rs2, setRs2] = useState("x2");
  const [immediate, setImmediate] = useState("4");
  const [registerText, setRegisterText] = useState(defaultRegisters);
  const [memoryText, setMemoryText] = useState(defaultMemory);
  const [state, setState] = useState<ProcessorState>(initialState);
  const [formError, setFormError] = useState("");

  const usesImmediate = opcode === "ADDI" || opcode === "LW" || opcode === "SW";
  const usesRs2 = opcode === "ADD" || opcode === "SUB" || opcode === "SW";
  const createsDestination = opcode !== "SW";
  const usesMemory = opcode === "LW" || opcode === "SW";

  function buildInstruction(): Instruction {
    return { opcode, rd: createsDestination ? rd.trim() : undefined, rs1: rs1.trim(), rs2: usesRs2 ? rs2.trim() : undefined, immediate: usesImmediate && immediate.trim() !== "" ? Number(immediate) : undefined };
  }

  function start() {
    const instruction = buildInstruction();
    const error = validateInstruction(instruction);
    const registerError = validateRegisterValues(registerText);
    const memoryError = usesMemory ? validateMemoryValues(memoryText) : null;
    const registerValues = parseValues(registerText);
    const sourceRegisters = [instruction.rs1, instruction.rs2].filter(Boolean) as string[];
    const missingSource = sourceRegisters.find((register) => registerValues[register] === undefined);
    const memoryAddress = instruction.rs1 && instruction.immediate !== undefined ? registerValues[instruction.rs1] + instruction.immediate : undefined;
    const needsMemoryValue = instruction.opcode === "LW" && memoryAddress !== undefined && parseValues(memoryText)[String(memoryAddress)] === undefined;
    if (error || registerError || memoryError || missingSource || needsMemoryValue) {
      setFormError(error ?? registerError ?? memoryError ?? (missingSource ? `Enter a value for source register ${missingSource} in the Registers field.` : `Memory address ${memoryAddress} has no value. Add it to the Memory field, such as ${memoryAddress}=42.`));
      return;
    }
    setFormError("");
    setState(startSimulation(instruction, parseValues(registerText) as Record<string, number>, parseValues(memoryText) as Record<number, number>));
  }

  function reset() {
    setState(initialState);
    setFormError("");
  }

  const stageDescription: Record<string, string> = {
    IF: "The processor fetches the instruction at the current program counter (PC = 0).",
    ID: state.instruction ? `The ${state.instruction.opcode} instruction is decoded. Reading ${[state.instruction.rs1, state.instruction.rs2].filter(Boolean).map((register) => `${register} = ${state.registers[register as string] ?? "—"}`).join(" and ")}.` : "The instruction is decoded and the required source registers are read.",
    EX: state.instruction?.opcode === "LW" || state.instruction?.opcode === "SW" ? `The ALU calculates the effective address: ${state.aluResult ?? "—"}.` : `The ALU calculates the result: ${state.aluResult ?? "—"}.`,
    MEM: state.instruction?.opcode === "LW" ? `Memory is read and returns ${state.memoryResult ?? "—"}.` : state.instruction?.opcode === "SW" ? "The value is stored in data memory." : "This instruction does not access data memory.",
    WB: state.instruction?.opcode === "SW" ? "Store instructions do not write a result back to the register file." : `The result ${state.writeBackValue ?? "—"} is written to ${state.instruction?.rd ?? "the register file"}.`,
  };

  const handleTextChange = (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) => setter(event.target.value);

  return <main className="app-shell">
    <header><p className="eyebrow">Computer Architecture • Interactive Lesson</p><h1>Processor Pipeline Walkthrough</h1><p>Follow one instruction through the five stages of a simplified RISC-V-style processor.</p></header>
    <section className="layout">
      <form className="panel input-panel" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); start(); }}>
        <h2>1. Enter an instruction</h2>
        <p className="section-intro">Choose what the processor should do, then provide the register and memory values it needs.</p>
        <label>Instruction<select value={opcode} onChange={(event) => setOpcode(event.target.value as Opcode)}>{["ADD", "SUB", "ADDI", "LW", "SW"].map((item) => <option key={item}>{item}</option>)}</select><span className="field-help">{{ ADD: "Add two register values and save the result.", SUB: "Subtract one register value from another.", ADDI: "Add a number directly to a register value.", LW: "Load a value from memory into a register.", SW: "Store a register value into memory." }[opcode]}</span></label>
        <label className={!createsDestination ? "disabled-field" : ""}>Destination register<input disabled={!createsDestination} value={rd} onChange={(event) => setRd(event.target.value)} placeholder="x3" /><span className="field-help">{createsDestination ? "Where the result will be saved, such as x3." : "Not used by SW because store instructions write to memory instead."}</span></label>
        <label>Source register 1<input value={rs1} onChange={(event) => setRs1(event.target.value)} placeholder="x1" /><span className="field-help">The first register value used by the instruction, such as x1.</span></label>
        <label className={!usesRs2 ? "disabled-field" : ""}>{opcode === "SW" ? "Value register" : "Source register 2"}<input disabled={!usesRs2} value={rs2} onChange={(event) => setRs2(event.target.value)} placeholder="x2" /><span className="field-help">{usesRs2 ? "The second register value used, or the value that SW will store." : "Not used by this instruction."}</span></label>
        <label className={!usesImmediate ? "disabled-field" : ""}>{opcode === "SW" || opcode === "LW" ? "Memory offset" : "Immediate value"}<input disabled={!usesImmediate} type="number" value={immediate} onChange={(event) => setImmediate(event.target.value)} /><span className="field-help">{usesImmediate ? "Enter a whole number. For memory, the processor adds this offset to Source register 1." : "Not used by this instruction."}</span></label>
        <label>Registers <span className="hint">Required format</span><input value={registerText} onChange={(event) => setRegisterText(event.target.value)} placeholder="x1=10, x2=5, x3=0" /><span className="field-help">Give each register a number. Example: x1=10, x2=5. Valid registers are x0 through x31.</span></label>
        <label className={!usesMemory ? "disabled-field" : ""}>Memory <span className="hint">{usesMemory ? "Required format" : "Not needed"}</span><input disabled={!usesMemory} value={memoryText} onChange={(event) => setMemoryText(event.target.value)} placeholder="100=42, 104=17" /><span className="field-help">{usesMemory ? "Give each memory address a stored number. Example: 100=42, 104=17." : "Not used by ADD, SUB, or ADDI."}</span></label>
        {formError && <p className="error" role="alert">{formError}</p>}
        <div className="button-row"><button type="submit">Start walkthrough</button><button type="button" className="secondary" onClick={reset}>Reset</button></div>
      </form>
      <div className="scroll-guide" aria-label="Instructions for using the walkthrough">
        <div className="guide-graphic"><img src={catImage} alt="A friendly black cartoon cat" /></div>
        <div className="speech-bubble"><strong>Input your instruction above!</strong><span>Then scroll down to see the walkthrough.</span></div>
        <div className="guide-arrow" aria-hidden="true">↓</div>
      </div>
      <section className="panel walkthrough-panel"><h2>2. Advance through the pipeline</h2><div className="pipeline" aria-label="Processor pipeline stages">{STAGES.map((stage) => <div key={stage} className={`stage ${state.currentStage === stage ? "active" : ""} ${state.completedStages.includes(stage) ? "complete" : ""}`}><strong>{stage}</strong><span>{state.currentStage === stage ? "Current" : state.completedStages.includes(stage) ? "Complete" : "Upcoming"}</span></div>)}</div><div className="stage-card"><p className="stage-label">{state.currentStage ? `Stage ${STAGES.indexOf(state.currentStage) + 1} of 5` : "Ready to begin"}</p><h3>{state.currentStage ? ({ IF: "Instruction Fetch", ID: "Instruction Decode", EX: "Execute", MEM: "Memory Access", WB: "Write Back" }[state.currentStage]) : "Enter an instruction to begin"}</h3><p>{state.currentStage ? stageDescription[state.currentStage] : "Choose an instruction and provide its values in the input panel."}</p>{state.instruction && <div className="details"><code>{formatInstruction(state.instruction)}</code><div className="state-panels"><StateValues title="Register values" values={state.registers} /><StateValues title="Memory values" values={state.memory} numericKeys /></div></div>}</div><button className="next-button" onClick={() => setState(advanceStage(state))} disabled={!state.currentStage || state.currentStage === "WB"}>Next stage</button>{state.currentStage === "WB" && <p className="success">Walkthrough complete. The final processor state is shown above.</p>}</section>
    </section>
  </main>;
}
