/** @type {import('tailwindcss').Config} */
export default {
	content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
	theme: {
		extend: {
			fontFamily: {
				sans: ['"Styrene UI"', 'system-ui', 'sans-serif'],
				logo: ['"Futura Bold Condensed"', 'sans-serif'],
			},
			backgroundImage: {
				'oko-gradient':
					'linear-gradient(to right, #FF0041 0%, #CD002C 15%, #630000 100%)',
			},
		},
	},
	plugins: [],
}
