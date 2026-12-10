import type { Position, Range, TextEdit } from 'coc.nvim'

interface AppliedEdit {
	before: Range
	after: Range
}

export function comparePosition(a: Position, b: Position): number {
	return a.line - b.line || a.character - b.character
}

function shiftPosition(position: Position, before: Position, after: Position): Position {
	return {
		line: position.line + after.line - before.line,
		character: position.line === before.line
			? position.character + after.character - before.character
			: position.character,
	}
}

function advancePosition(start: Position, text: string): Position {
	const lines = text.split(/\r?\n/)
	const lastLineLength = lines[lines.length - 1].length
	return {
		line: start.line + lines.length - 1,
		character: lines.length === 1 ? start.character + lastLineLength : lastLineLength,
	}
}

function projectPosition(position: Position, edits: AppliedEdit[], isEnd: boolean): Position {
	// An end at the start of an edit belongs to the preceding text.
	let low = 0
	let high = edits.length
	while (low < high) {
		const mid = Math.floor((low + high) / 2)
		const comparison = comparePosition(edits[mid].before.start, position)
		if (comparison < 0 || (comparison === 0 && !isEnd)) low = mid + 1
		else high = mid
	}

	const edit = edits[low - 1]
	if (!edit) return position
	if (comparePosition(position, edit.before.end) < 0) {
		return isEnd ? edit.after.end : edit.after.start
	}
	return shiftPosition(position, edit.before.end, edit.after.end)
}

export function getAppliedEditRanges(edits: TextEdit[], previous: Range[] = []): Range[] {
	// Positions in one batch refer to the text before that batch.
	const sorted = edits.slice().sort((a, b) => comparePosition(a.range.start, b.range.start))
	const applied: AppliedEdit[] = []
	for (const { range: before, newText } of sorted) {
		const preceding = applied[applied.length - 1]
		const start = preceding
			? shiftPosition(before.start, preceding.before.end, preceding.after.end)
			: before.start
		applied.push({ before, after: { start, end: advancePosition(start, newText) } })
	}

	const ranges = previous.map(range => {
		const start = projectPosition(range.start, applied, false)
		const end = projectPosition(range.end, applied, true)
		// A deletion can leave an empty range on an insertion boundary.
		return { start, end: comparePosition(end, start) < 0 ? start : end }
	})
	ranges.push(...applied.map(edit => edit.after))
	return ranges.sort((a, b) => comparePosition(a.start, b.start))
}
