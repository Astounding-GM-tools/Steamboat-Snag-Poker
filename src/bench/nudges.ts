import { mount } from 'svelte';
import NudgeBench from './NudgeBench.svelte';
import '../ui/app.css';

mount(NudgeBench, { target: document.getElementById('bench')! });
