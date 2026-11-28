import { mount } from 'svelte';
import Dialogue from './Dialogue.svelte';
import { filmCadence } from '../ui/cadence';
import '../ui/app.css';
import '../ui/table.css';

// A phone in its frame: short screens get the compact table, as the game decides at load.
document.documentElement.classList.toggle('short', window.innerHeight <= 740);
mount(Dialogue, { target: document.getElementById('bench')! });
filmCadence();
