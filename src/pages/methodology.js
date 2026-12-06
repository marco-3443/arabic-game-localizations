import '../styles/platform.css';
import { initFooter, initShell } from '../ui/layout.js';
import { initShield } from '../security/shield.js';

async function init() {
  void initShell();
  initFooter();
  await initShield();
}

init();
