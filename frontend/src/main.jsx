import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import './index.css';
import App from './App.jsx';
import {installSmoothTyping} from './lib/smoothTyping';
const removeSmoothTyping=installSmoothTyping();
if(import.meta.hot)import.meta.hot.dispose(removeSmoothTyping);

// Site-wide interaction preference requested by the owner.
for (const event of ['copy','cut','paste','selectstart']) document.addEventListener(event,event=>event.preventDefault(),true);
document.addEventListener('keydown',event=>{if((event.ctrlKey||event.metaKey)&&['a','c','v','x'].includes(event.key.toLowerCase()))event.preventDefault();},true);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
);
