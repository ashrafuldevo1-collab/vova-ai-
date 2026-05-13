
export type SessionState = 'disconnected' | 'connecting' | 'listening' | 'speaking';

export interface ToolCall {
  name: string;
  args: any;
  id: string;
}

export interface AudioConfig {
  inputSampleRate: number;
  outputSampleRate: number;
}

export interface PersonalitySettings {
  sassiness: number;
  flirtiness: number;
  wit: number;
}
