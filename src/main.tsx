import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { db } from './db/db';
import './styles.css';
import { Foot, Scene } from './ui/parts';

const root = createRoot(document.getElementById('root')!);

db.open()
  .then(() => {
    // Ask the browser not to evict this app's data under storage pressure. Export is still the real backup.
    void navigator.storage?.persist?.().catch(() => {});
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((err) => {
    console.error(err);
    root.render(
      <div className="app">
        <main className="scroll">
          <Scene pose="sit" />
          <div className="say">
            <h1 className="h1">Can't open storage</h1>
            <p>Private browsing blocks it. Open the app in a normal window or from your Home Screen.</p>
          </div>
        </main>
        <Foot main="Try again" onMain={() => location.reload()} />
      </div>,
    );
  });
