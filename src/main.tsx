import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ensureSeed } from './db/db';
import './styles.css';
import { Empty, Page } from './ui/gym';

const root = createRoot(document.getElementById('root')!);

ensureSeed()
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
      <Page title="Limber-Lemur" foot="none">
        <Empty title="Can't open storage" text="Private browsing blocks it. Open the app in a normal window or from your Home Screen.">
          <button className="plank" onClick={() => location.reload()}>
            Try again
          </button>
        </Empty>
      </Page>,
    );
  });
