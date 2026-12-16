import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './app';
import { requestPersistence } from './db';
import { preloadOCR } from './ocr';
import './styles.css';

render(<App />, document.getElementById('app')!);

registerSW({ immediate: true });
requestPersistence();

// Prépare le scan hors ligne en arrière-plan, une fois, quand on est connecté
if (navigator.onLine && localStorage.getItem('moexpenses.ocrReady') !== '1') {
  setTimeout(() => preloadOCR().catch(() => {}), 4000);
}
