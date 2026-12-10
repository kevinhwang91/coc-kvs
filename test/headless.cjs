const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join, resolve } = require('node:path')

const extension = resolve(__dirname, '..')
const coc = resolve(process.env.COC_NVIM_PATH || join(extension, '..', 'coc.nvim'))
assert(existsSync(join(coc, 'build', 'index.js')), 'Set COC_NVIM_PATH to a built coc.nvim checkout')
assert(existsSync(join(extension, 'lib', 'index.js')), 'Run the extension build before the headless test')

const temp = mkdtempSync(join(tmpdir(), 'coc-kvs-test-'))
try {
	for (const name of ['cache', 'config', 'data', 'fixture', 'project', 'state']) {
		mkdirSync(join(temp, name))
	}
	copyFileSync(join(__dirname, 'fixture.cjs'), join(temp, 'fixture', 'index.js'))
	writeFileSync(join(temp, 'fixture', 'package.json'), JSON.stringify({
		name: 'coc-kvs-test-fixture',
		version: '1.0.0',
		main: 'index.js',
		engines: { coc: '^0.0.82' },
		activationEvents: ['*'],
	}))

	const result = spawnSync('nvim', ['--headless', '-u', join(__dirname, 'init.lua'), '-i', 'NONE', '-n'], {
		cwd: join(temp, 'project'),
		env: {
			...process.env,
			KVS_TEST_DIR: temp,
			KVS_EXTENSION_PATH: extension,
			COC_NVIM_PATH: coc,
			XDG_CACHE_HOME: join(temp, 'cache'),
			XDG_STATE_HOME: join(temp, 'state'),
			NVIM_LOG_FILE: join(temp, 'nvim.log'),
			NVIM_COC_LOG_FILE: join(temp, 'coc.log'),
		},
		timeout: 30_000,
		stdio: 'inherit',
	})
	if (result.error) throw result.error
	assert.equal(result.status, 0, 'Neovim regression tests failed')
	const log = join(temp, 'coc.log')
	if (existsSync(log)) assert.doesNotMatch(readFileSync(log, 'utf8'), /unhandledRejection/i)
} finally {
	rmSync(temp, { recursive: true, force: true })
}
