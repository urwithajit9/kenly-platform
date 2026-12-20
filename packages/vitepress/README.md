# @kenly/vitepress

Kenly quizzes in VitePress.

```bash
npm i @kenly/vitepress
```

```js
// .vitepress/config.mjs
import { defineConfig } from "vitepress";
import { withKenly } from "@kenly/vitepress";
export default withKenly(defineConfig({ title: "My docs" }), {
  host: "your-workspace",
  nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] },
});
```

```js
// .vitepress/theme/index.js
import DefaultTheme from "vitepress/theme";
import { KenlyQuiz } from "@kenly/vitepress/theme";
export default { extends: DefaultTheme, enhanceApp({ app }) { app.component("KenlyQuiz", KenlyQuiz); } };
```

```md
<KenlyQuiz quiz="kenly/env-and-secrets" />
<KenlyQuiz quiz="kenly/vite" mode="modal" label="Test your Vite skills" />
```
