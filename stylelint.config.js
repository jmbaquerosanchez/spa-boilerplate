/** @type {import('stylelint').Config} */
export default {
  extends: ['stylelint-config-standard'],
  plugins: ['stylelint-declaration-strict-value'],
  // Every exception says why, and goes away when it is no longer needed, as in eslint.config.js.
  reportDescriptionlessDisables: true,
  reportNeedlessDisables: true,
  rules: {
    // Blank lines are formatting, which is up to Prettier.
    'comment-empty-line-before': null,
    'custom-property-empty-line-before': null,
    // From CSS Modules.
    'property-no-unknown': [true, { ignoreProperties: ['composes'] }],

    // § CSS of docs/conventions.md.
    'selector-class-pattern': [
      '^[a-z][a-zA-Z0-9]*$',
      { message: 'Expected class selector "%s" to be camelCase' },
    ],
    'unit-allowed-list': [
      ['rem', '%', 'fr', 's', 'lh', 'ch'],
      { ignoreProperties: { px: ['/^border/', '/^outline/'] } },
    ],
    // Colours, spacings and typography come from the variables of src/ui/global.css. Defining one
    // there is not checked: the rule matches the name of the property, and --color-text is not color.
    'scale-unlimited/declaration-strict-value': [
      [
        '/color$/',
        '/^margin/',
        '/^padding/',
        '/gap$/',
        'font-size',
        'font-family',
        'font-weight',
        'line-height',
        'box-shadow',
      ],
      {
        // Finds a colour inside border, background or outline. It misses lh inside the shorthand
        // of margin or padding, because its expansion does not know that unit.
        expandShorthand: true,
        // calc() combines variables, but rgb() would be a colour written by hand.
        ignoreFunctions: { '/color$/': false },
        ignoreValues: [
          '/^0$/',
          'auto',
          'inherit',
          'none',
          'transparent',
          'currentColor',
        ],
      },
    ],
  },
};
