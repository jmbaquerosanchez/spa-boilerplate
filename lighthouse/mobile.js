import { lighthouseConfig } from './config.js';

// Setting: on a mobile it only informs, because without SSR the first load is penalized there. It
// runs before desktop, so that its scores are there even if desktop fails.
export default lighthouseConfig('mobile', 'warn');
