// eslint-disable-next-line import/extensions
const { createConfig } = require("../../support/cspell-config/index.js");

module.exports = createConfig({
  // The project that dev/createFixture.mjs writes
  ignorePaths: ["**/dev/fixtures/**"],
  // Names of the libraries the graph uses and of the bundler of the website, and the words of ARIA and of React Flow
  words: [
    "elkjs",
    "haspopup",
    "menuitemradio",
    "nodrag",
    "nokey",
    "nopan",
    "roledescription",
    "Rspack",
    "spinbutton",
  ],
});
