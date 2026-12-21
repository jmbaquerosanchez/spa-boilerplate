/** @type {import('size-limit').SizeLimitConfig} */
export default [
  {
    name: 'JavaScript',
    path: 'dist/**/*.js',
    // Setting: the ceiling for the finished app, not a limit fitted to the example.
    limit: '130 kB',
    gzip: true,
  },
];
