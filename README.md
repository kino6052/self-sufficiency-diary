# On the land

An offline, first-person diary about learning to live on a small property in eastern Poland. Start with a kitchen question. How many potatoes did I actually use?

[Living design and implementation plan](SPEC.md)

## Play the opening exercise

With Node.js 24 and npm, run `npm ci` once and `npm run build`. Open `dist/index.html` directly. You can copy that single file to an offline device. Browser storage keeps one automatic save where permitted. Moving the file or switching browsers may leave that save behind.

Check a receipt, weigh the contents of the cupboard, take time off, then choose a small experiment or more observation. The exercise ends at that decision. The full month, growing cycle and configurable world are planned.

## Develop

Write a failing example for a decision first. Run `node --test --test-name-pattern=receipt tests/diary.test.js` for a focused check. Use `npm run build` for a typed browser build. Before pushing, run `npm run check` for all regressions and the build, then smoke-test the offline file including reload.

The public simulation functions are in [src/diary.ts](src/diary.ts). Try them without a browser from the project directory.

```sh
node --input-type=module -e "import {start,choose} from './src/diary.ts'; console.log(['cupboard','receipt','estimate'].reduce(choose,start()))"
```

## Play the independent sandboxes

Open `dist/sandboxes.html` after building. Each experiment has two versions accessible from the menu above the title. Progress is stored separately for each version. Start over clears only the selected version. The inspector shows fictional parameters and hidden causes. The ordinary diary save is independent.

Try **Four mornings at the barrel**. Water both groups each morning. Repeat with the same rainfall arriving one day later. Then try a spare bucket or prioritize seedlings. Compare overflow, total shortage and seedling shortage.

See [the experiment plan](SANDBOXES.md) for coverage, testing and integration.
