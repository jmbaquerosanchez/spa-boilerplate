export default {
  extends: ['@commitlint/config-conventional'],
  // The default ones also let through reverts, fixups and version numbers.
  defaultIgnores: false,
  ignores: [
    /**
     * Git writes the message of a merge.
     * @param {string} message
     */
    (message) => message.startsWith('Merge '),
  ],
};
