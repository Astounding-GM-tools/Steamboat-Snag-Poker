import { mount } from 'svelte';
import Seats from './Seats.svelte';
import '../ui/app.css';
import '../ui/table.css';

mount(Seats, { target: document.getElementById('bench')! });
