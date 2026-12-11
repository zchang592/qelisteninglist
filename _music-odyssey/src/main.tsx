import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import '@fontsource/instrument-serif/latin-400.css';
import '@fontsource/instrument-serif/latin-400-italic.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-500-italic.css';
import '@fontsource-variable/dm-sans/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import { NotFound } from './components/Elements';
import { Layout } from './components/Layout';
import { StudyProvider } from './lib/study';
import { Chapter } from './pages/Chapter';
import { Era } from './pages/Era';
import { Explore } from './pages/Explore';
import { Home } from './pages/Home';
import { Archive, DailyStudy, Progress } from './pages/Study';
import { Training, TrainingMode } from './pages/Training';
import './styles/base.css';
import './styles/home.css';
import './styles/atlas.css';
import './styles/themes.css';
import './styles/study.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <StudyProvider>
        <Routes>
          <Route element={<Layout/>}>
            <Route index element={<Home/>}/>
            <Route path="explore" element={<Explore/>}/>
            <Route path="eras/:eraId" element={<Era/>}/>
            <Route path="chapters/:chapterId" element={<Chapter/>}/>
            <Route path="training" element={<Training/>}/>
            <Route path="training/:modeId" element={<TrainingMode/>}/>
            <Route path="daily" element={<DailyStudy/>}/>
            <Route path="listening" element={<Archive/>}/>
            <Route path="progress" element={<Progress/>}/>
            <Route path="*" element={<NotFound/>}/>
          </Route>
        </Routes>
      </StudyProvider>
    </HashRouter>
  </StrictMode>,
);
