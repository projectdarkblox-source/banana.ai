import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProjectHub } from '@/pages/ProjectHub';
import { StudioPage } from '@/pages/StudioPage';
import { Toaster } from 'sonner';
function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<ProjectHub />} />
        <Route path="/project/:sessionId" element={<StudioPage />} />
      </Routes>
      <Toaster richColors position="top-center" />
    </>
  );
}
export default App;