import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ProductivityProvider } from './context/ProductivityContext';
import { ThemeProvider } from './context/ThemeContext';
import './index.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <ProductivityProvider>
        <App />
      </ProductivityProvider>
    </ThemeProvider>
  </StrictMode>,
);
