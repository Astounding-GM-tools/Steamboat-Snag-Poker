import { mount } from 'svelte';
import BingoBench from './BingoBench.svelte';
import '../ui/app.css';
import '../ui/table.css';

mount(BingoBench, { target: document.getElementById('bench')! });
