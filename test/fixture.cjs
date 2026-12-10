const { commands, languages, workspace } = require('coc.nvim')

function edit(line, start, end, newText) {
	return { range: { start: { line, character: start }, end: { line, character: end } }, newText }
}

function documentEdit(uri, edits) {
	return { textDocument: { uri, version: null }, edits }
}

exports.activate = ({ subscriptions }) => {
	const selector = [{ language: 'txt', scheme: 'file' }]
	const nameRange = edit(0, 3, 5, '').range
	const symbol = {
		name: 'parent',
		kind: 5,
		range: edit(0, 0, 8, '').range,
		selectionRange: nameRange,
		children: [{ name: 'fn', kind: 12, range: nameRange, selectionRange: nameRange }],
	}
	subscriptions.push(languages.registerDocumentSymbolProvider(selector, {
		provideDocumentSymbols: () => [symbol],
	}))
	subscriptions.push(languages.registerRenameProvider(selector, {
		prepareRename: () => nameRange,
		provideRenameEdits: (document, _position, newName) => ({
			changes: {
				[document.uri]: [edit(0, 3, 5, newName), edit(0, 6, 8, newName)],
				[document.uri.replace('-a.txt', '-b.txt')]: [edit(0, 3, 5, newName)],
			},
		}),
	}))
	subscriptions.push(commands.registerCommand('kvsTest.apply', (mode, left, right, moved, created) => {
		const rightEdit = documentEdit(right, [edit(0, 3, 5, 'new')])
		if (mode === 'same') {
			return workspace.applyEdit({
				documentChanges: [
					documentEdit(left, [edit(0, 3, 5, 'new')]),
					documentEdit(left, [edit(1, 0, 2, 'new')]),
				],
			})
		}
		if (mode === 'multiline') {
			return workspace.applyEdit({
				documentChanges: [
					documentEdit(left, [edit(0, 6, 8, 'ok'), edit(0, 3, 5, 'A\n中😀Z'), edit(1, 0, 2, 'done')]),
					documentEdit(left, [edit(0, 0, 0, 'x:')]),
					rightEdit,
				],
			})
		}
		return workspace.applyEdit({
			documentChanges: [
				{ kind: 'create', uri: created },
				documentEdit(left, [edit(0, 3, 5, 'new')]),
				{ kind: 'rename', oldUri: left, newUri: moved },
				rightEdit,
			],
		})
	}))
}
