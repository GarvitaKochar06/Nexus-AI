/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        canvas: "rgb(var(--canvas) / <alpha-value>)",
        slate: Object.fromEntries([50,100,200,300,400,500,600,700,800,900,950].map(n =>
          [n, "rgb(var(--slate-" + n + ") / <alpha-value>)"])),
        cyan: Object.fromEntries([50,100,200,300,400,500,600,700,800,900,950].map(n =>
          [n, "rgb(var(--accent) / <alpha-value>)"])),
        ...Object.fromEntries(["rose","red","emerald","green","yellow","amber","orange"].map(color =>
          [color, Object.fromEntries([200,300,400,500,950].map(n =>
            [n, "rgb(var(--" + (["rose","red"].includes(color) ? "danger" : ["green","emerald"].includes(color) ? "positive" : "warning") + ") / <alpha-value>)"]))])),
      },
    },
  },
  plugins: [],
};
