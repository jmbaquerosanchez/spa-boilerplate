import { lighthouseConfig } from './config.js';

// Setting: on desktop the scores have to be met, or the command fails.
export default lighthouseConfig('desktop', 'error');
