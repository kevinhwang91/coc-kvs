import { commands, type ExtensionContext } from 'coc.nvim'
import { editStateToQuickfixItems } from './handler/rename'
import { getDocumentSymbols } from './handler/symbol'

export function activate(context: ExtensionContext): void {
	context.subscriptions.push(
		commands.registerCommand('kvs.symbol.docSymbols', getDocumentSymbols),
		commands.registerCommand('kvs.rename.toQuickfixItems', editStateToQuickfixItems)
	)
}
