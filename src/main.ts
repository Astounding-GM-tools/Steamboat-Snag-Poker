import { mount } from 'svelte';
import App from './ui/App.svelte';
import { filmCadence } from './ui/cadence';
import { keepFullscreen } from './ui/fullscreen';
import { reportErrors } from './report';
import { selfUpdate } from './selfUpdate';
import './ui/app.css';
import './ui/table.css';

// Short screens get a compact table. Decided once, at load (when a phone's
// browser bars are showing), so the layout never shifts if they hide later.
document.documentElement.classList.toggle('short', window.innerHeight <= 740);

// (First: an error while the game starts is worth knowing about too.)
reportErrors();

// Development: the shared link's picture (`?og`, src/ui/OgCard.svelte), alone, to be photographed (npm run og).
const og = import.meta.env.DEV && new URLSearchParams(location.search).has('og');
if (og) import('./ui/OgCard.svelte').then((m) => mount(m.default, { target: document.getElementById('app')! }));
else mount(App, { target: document.getElementById('app')! });
filmCadence();
keepFullscreen();
selfUpdate();
