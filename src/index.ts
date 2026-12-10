import { commands, ExtensionContext, workspace } from 'coc.nvim'
import Handler from './handler'

export async function activate(context: ExtensionContext): Promise<void> {
	const { subscriptions } = context
	const handler = new Handler(workspace.nvim, context.logger)

	subscriptions.push(commands.registerCommand('kvs.symbol.docSymbols', async (bufnr, kinds) => {
		return await handler.symbols.getDocumentSymbols(bufnr, kinds)
	}))
	subscriptions.push(commands.registerCommand('kvs.rename.toQuickfixItems', async () => {
		return await handler.rename.editStateToQuickfixItems()
	}))
}
