local audit = assert(vim.env.KVS_TEST_DIR)
vim.opt.packpath = vim.env.VIMRUNTIME
vim.opt.runtimepath:prepend({
	assert(vim.env.COC_NVIM_PATH),
	assert(vim.env.KVS_EXTENSION_PATH),
	audit .. '/fixture',
})
vim.g.coc_config_home = audit .. '/config'
vim.g.coc_data_home = audit .. '/data'
vim.g.coc_start_at_startup = 0
vim.g.coc_node_path = vim.fn.exepath('node')

local function action(name, ...)
	local args = { name, ... }
	local done, result, err
	args[#args + 1] = function(e, r)
		done, result, err = true, r, e
	end
	vim.fn.CocActionAsync(unpack(args))
	assert(vim.wait(5000, function() return done end), 'Coc action timed out: ' .. name)
	assert(err == vim.NIL, tostring(err))
	if result ~= vim.NIL then return result end
end

local function run(name, ...)
	return action('runCommand', name, ...)
end

local function equal(expected, actual)
	assert(vim.deep_equal(expected, actual), ('Expected %s, got %s'):format(vim.inspect(expected), vim.inspect(actual)))
end

local function open_file(name, filetype, lines)
	local path = audit .. '/project/' .. name
	vim.fn.writefile(lines, path)
	vim.cmd.edit(path)
	vim.bo.filetype = filetype
	return vim.uri_from_fname(path)
end

local function open_pair(name)
	local right = open_file(name .. '-b.txt', 'txt', { '中😀fn fn', 'fn' })
	local left = open_file(name .. '-a.txt', 'txt', { '中😀fn fn', 'fn' })
	action('ensureDocument', vim.api.nvim_get_current_buf())
	return left, right
end

local function quickfix_items()
	return run('kvs.rename.toQuickfixItems')
end

local function coordinates(items)
	return vim.tbl_map(function(item)
		return { item.lnum, item.col, item.end_lnum, item.end_col }
	end, items)
end

local function test()
	local first = open_file('symbols.txt', 'txt', { '中😀fn fn' })
	vim.cmd.CocStart()
	assert(vim.wait(8000, function() return vim.g.coc_service_initialized == 1 end), 'Coc did not initialize')
	local bufnr = vim.uri_to_bufnr(first)

	local expected = { {
		name = 'fn',
		kind = 'Function',
		level = 1,
		range = { start = { line = 0, character = 7 }, ['end'] = { line = 0, character = 9 } },
	} }
	equal(expected, run('kvs.symbol.docSymbols', bufnr, { 'function' }))
	equal(expected, vim.fn.CocAction('runCommand', 'kvs.symbol.docSymbols', bufnr, { 'Function' }))
	equal({}, run('kvs.symbol.docSymbols', bufnr, { 'Method' }))
	local all = run('kvs.symbol.docSymbols')
	equal('parent', all[1].name)
	equal(0, all[1].level)
	equal(expected[1], all[2])

	local left, right = open_pair('rename')
	vim.api.nvim_win_set_cursor(0, { 1, 7 })
	assert(action('rename', 'longer'))
	local items = quickfix_items()
	equal({ { 1, 8, 1, 14 }, { 1, 15, 1, 21 }, { 1, 8, 1, 14 } }, coordinates(items))
	equal({ left, left, right }, vim.tbl_map(function(item) return item.uri end, items))
	equal('中😀longer longer', items[2].text)
	run('workspace.undo')
	equal(nil, quickfix_items())

	left, right = open_pair('same')
	assert(run('kvsTest.apply', 'same', left, right))
	equal(nil, quickfix_items())

	left, right = open_pair('multiline')
	assert(run('kvsTest.apply', 'multiline', left, right))
	equal({ { 1, 1, 1, 3 }, { 1, 10, 2, 9 }, { 2, 10, 2, 12 }, { 3, 1, 3, 5 }, { 1, 8, 1, 11 } },
		coordinates(quickfix_items()))

	left, right = open_pair('resource')
	local moved = vim.uri_from_fname(audit .. '/project/moved.txt')
	local created = vim.uri_from_fname(audit .. '/project/created.txt')
	assert(run('kvsTest.apply', 'resource', left, right, moved, created))
	items = quickfix_items()
	equal({ moved, right }, vim.tbl_map(function(item) return item.uri end, items))
	equal({ { 1, 8, 1, 11 }, { 1, 8, 1, 11 } }, coordinates(items))

	open_file('no-service.go', 'go', { 'package main' })
	open_file('no-service.cpp', 'cpp', { 'int main() {}' })
	vim.wait(2200, function() return false end, 25)
	print('coc-kvs headless tests passed')
end

vim.api.nvim_create_autocmd('VimEnter', {
	once = true,
	callback = function()
		vim.schedule(function()
			local ok, error_message = xpcall(test, debug.traceback)
			if ok then vim.cmd('qa!') else
				vim.api.nvim_err_writeln(error_message)
				vim.cmd('cquit')
			end
		end)
	end,
})
