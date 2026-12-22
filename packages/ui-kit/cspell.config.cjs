// eslint-disable-next-line import/extensions
const { createConfig } = require("../../support/cspell-config/index.js");

module.exports = createConfig({
  // ARIA attributes and roles
  words: [
    "describedby",
    "haspopup",
    "labelledby",
    "menuitemcheckbox",
    "menuitemradio",
    "spinbutton",
  ],
});
