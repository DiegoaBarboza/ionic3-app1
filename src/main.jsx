import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import Dialogos from './components/Dialogos.jsx';
import '@fontsource-variable/inter';
import '@fontsource-variable/sora';
import './index.css';
// depois do CSS geral, para ganhar os empates de prioridade (tudo está sob .inicio)
import './styles/inicio.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Dialogos />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
