import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { FormatPage } from './modules/format/view/FormatPage.tsx';
import './styles.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <FormatPage />
  </StrictMode>,
);
