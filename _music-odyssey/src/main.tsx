import {AccountProvider} from './lib/account';
import './lib/offline';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import '@fontsource-variable/inter/wght.css';
import { NotFound } from './components/Elements';
import { Layout } from './components/Layout';
import { StudyProvider } from './lib/study';
import { Labs } from './pages/Labs';
import { Studio } from './pages/Studio';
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
import './styles/labs.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <AccountProvider><StudyProvider>
        <Routes>
          <Route element={<Layout/>}>
            <Route path="labs/:lab" element={<Labs/>}/>
            <Route path="studio" element={<Studio/>}/>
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
      </StudyProvider></AccountProvider>
    </HashRouter>
  </StrictMode>,
);
