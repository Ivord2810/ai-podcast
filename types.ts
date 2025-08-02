
export interface ScriptLine {
  speaker: string;
  dialogue: string;
}

export interface PodcastData {
  title: string;
  summary: string;
  host_persona: string;
  guest_persona:string;
  script: ScriptLine[];
}
