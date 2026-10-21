/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
	theme: {
		extend: {
			fontFamily: {
				sans: ['"Styrene UI"', 'system-ui', 'sans-serif'],
				logo: ['"Futura Bold Condensed"', 'sans-serif'],
			},
		},
	},
	plugins: [],
}
