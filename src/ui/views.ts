import type { Component } from 'svelte';
import type { GameState } from '../engine/state';
import { hasAgents, hasProjectManagement } from '../engine/game';
import Agents from './Agents.svelte';
import Editor from './Editor.svelte';
import ProjectManagement from './ProjectManagement.svelte';

export interface ViewDef {
  id: string;
  label: string;
  icon: string;
  component: Component;
  /** The view stays out of the navigation until this is true. */
  isAvailable: (s: GameState) => boolean;
}

/** Add a view here: its button appears, highlighted until first opened, once available. */
export const VIEWS: ViewDef[] = [
  { id: 'editor', label: 'Editor', icon: '</>', component: Editor, isAvailable: () => true },
  {
    id: 'projects',
    label: 'Project Management',
    icon: '☰',
    component: ProjectManagement,
    isAvailable: hasProjectManagement,
  },
  { id: 'agents', label: 'Agents', icon: '⌬', component: Agents, isAvailable: hasAgents },
];
