import {
	CreateFile,
	DeleteFile,
	RenameFile,
	TextDocumentEdit,
	TextEdit,
	workspace,
	type Location,
	type QuickfixItem,
	type Range,
	type WorkspaceEdit,
} from 'coc.nvim'
import { getAppliedEditRanges } from '../utils/position'

interface EditState {
	edit: WorkspaceEdit
	applied: boolean
}

function getLastAppliedEdit(): WorkspaceEdit | undefined {
	// Coc exposes workspace.inspectEdit but has no public getter for the last edit.
	const files = (workspace as unknown as { files?: { editState?: EditState } }).files
	const state = files?.editState
	return state?.applied ? state.edit : undefined
}

export async function editStateToQuickfixItems(): Promise<ReadonlyArray<QuickfixItem> | undefined> {
	const edit = getLastAppliedEdit()
	if (!edit) return

	const changes = edit.documentChanges ?? Object.entries(edit.changes ?? {}).map(
		([uri, edits]) => TextDocumentEdit.create({ uri, version: null }, edits)
	)
	const rangesByUri = new Map<string, Range[]>()
	for (const change of changes) {
		if (TextDocumentEdit.is(change)) {
			const { textDocument: { uri }, edits } = change
			if (edits.length === 0) continue
			if (edits.every(TextEdit.is)) {
				rangesByUri.set(uri, getAppliedEditRanges(edits, rangesByUri.get(uri)))
			} else {
				// A snippet's expansion and indentation depend on editor state.
				rangesByUri.delete(uri)
			}
		} else if (RenameFile.is(change)) {
			const ranges = rangesByUri.get(change.oldUri)
			rangesByUri.delete(change.oldUri)
			rangesByUri.delete(change.newUri)
			if (ranges) rangesByUri.set(change.newUri, ranges)
		} else if (DeleteFile.is(change) || (CreateFile.is(change) && change.options?.overwrite)) {
			rangesByUri.delete(change.uri)
		}
	}
	if (rangesByUri.size < 2) return

	const locations: Location[] = []
	for (const [uri, ranges] of rangesByUri) {
		for (const range of ranges) locations.push({ uri, range })
	}
	return workspace.getQuickfixList(locations)
}
