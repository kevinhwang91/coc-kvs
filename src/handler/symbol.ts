import { workspace, type Range } from 'coc.nvim'
import { comparePosition } from '../utils/position'

interface CocSymbol {
	text: string
	kind: string
	level: number
	range: Range
}

interface DocumentSymbolInfo {
	name: string
	kind: string
	level: number
	range: Range
}

export async function getDocumentSymbols(
	bufnr?: number,
	kinds?: string[]
): Promise<DocumentSymbolInfo[] | undefined> {
	const { nvim } = workspace
	const doc = workspace.getDocument(bufnr || (await nvim.buffer).id)
	if (!doc?.attached) return

	const symbols = await nvim.call('CocAction', ['documentSymbols', doc.bufnr]) as CocSymbol[] | null
	if (!Array.isArray(symbols) || symbols.length === 0 || !doc.attached) return

	const filter = kinds && new Set(kinds.map(kind => kind.toLowerCase()))
	const lines = doc.getLines()
	return symbols
		.filter(symbol => !filter || filter.has(symbol.kind.toLowerCase()))
		.sort((a, b) => comparePosition(a.range.start, b.range.start))
		.map(({ text, kind, level, range: { start, end } }) => ({
			name: text,
			kind,
			level,
			range: {
				start: {
					line: start.line,
					character: Buffer.byteLength((lines[start.line] ?? '').slice(0, start.character)),
				},
				end: {
					line: end.line,
					character: Buffer.byteLength((lines[end.line] ?? '').slice(0, end.character)),
				},
			},
		}))
}
