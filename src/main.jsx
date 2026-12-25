import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/barlow-condensed/500.css';
import '@fontsource/barlow-condensed/600.css';
import '@fontsource/barlow-condensed/700.css';
import '@fontsource/barlow-condensed/800.css';
import '@fontsource-variable/overpass/wght.css';
import '@fontsource/overpass-mono/500.css';
import '@fontsource/overpass-mono/600.css';

import './styles/base.css';
import './styles/tabs.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
