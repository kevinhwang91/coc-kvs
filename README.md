# coc-kvs

A personal coc.nvim extension for document symbols and cross-file rename locations.

## Commands

- `kvs.symbol.docSymbols` returns document symbols for the current or specified buffer. An optional list of symbol kinds filters the results. The returned range uses zero-based lines and byte columns.
- `kvs.rename.toQuickfixItems` returns quickfix items for the last applied workspace edit when it changed text in multiple files. Call it after Coc's `rename` action. The command reads Coc's internal edit state because the public API has no getter for the last edit. It reports positions for plain and annotated text edits.

## Development

Use Node.js 24.12 or later, Yarn Classic, and Neovim 0.13 with a built coc.nvim checkout. Use `COC_NVIM_PATH` to select the checkout for the headless tests. It defaults to a sibling `coc.nvim` directory.

```sh
yarn install --frozen-lockfile
yarn typecheck
yarn lint
yarn test
```

`yarn build` writes `lib/index.js` and `yarn watch` rebuilds it as sources change.
