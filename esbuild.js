const esbuild = require('esbuild')

async function start() {
	const watch = process.argv.includes('--watch')
	const options = {
		entryPoints: ['src/index.ts'],
		bundle: true,
		minify: process.env.NODE_ENV === 'production',
		sourcemap: process.env.NODE_ENV === 'development',
		logLevel: watch ? 'info' : 'warning',
		external: ['coc.nvim'],
		platform: 'node',
		target: 'node24',
		outfile: 'lib/index.js',
	}
	if (watch) {
		const context = await esbuild.context(options)
		await context.watch()
	} else {
		await esbuild.build(options)
	}
}

start().catch(error => {
	console.error(error)
	process.exitCode = 1
})
