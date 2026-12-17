// Rule 31 of rules/nextjs.md: app/app.css holds layout only; every colour, font family,
// type size, radius and shadow is a var(--…) token from docs/design/.

const TOKEN = String.raw`var\(--[a-z0-9-]+\)`;
const PART = `(${TOKEN}|0)`;
const tokensOnly = (extra) => [new RegExp(`^(${PART}(\\s+${PART})*|${extra.join("|")})$`)];

const config = {
  rules: {
    "color-no-hex": true,
    "color-named": "never",
    "function-disallowed-list": ["rgb", "rgba", "hsl", "hsla", "oklch"],
    "declaration-property-value-allowed-list": {
      "font-family": tokensOnly(["inherit"]),
      "font-size": tokensOnly(["inherit"]),
      "border-radius": tokensOnly(["inherit"]),
      "box-shadow": tokensOnly(["none", "inherit"]),
    },
  },
};

export default config;
