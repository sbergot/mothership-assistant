/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        mother: {
          1: "#ffffff",
          2: "#f2f3f5",
          3: "#dfe2e6",
          4: "#747b84",
          5: "#30343a",
          6: "#202328",
        },
      },
      screens: { print: { raw: "print" } },
    },
  },
  plugins: [],
};
