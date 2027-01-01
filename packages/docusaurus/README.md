# @kenly-dev/docusaurus

Kenly quizzes in a Docusaurus 3 site.

```bash
npm i @kenly-dev/docusaurus
```

```js
// docusaurus.config.js
plugins: [
  ["@kenly-dev/docusaurus", {
    host: "your-workspace",                       // optional: badges say "taken on <your site>"
    nudge: { quiz: "kenly/env-and-secrets", paths: ["/", "/blog/"], delay: 5 }, // optional corner card
  }],
],
```

Use the quiz in any MDX page by adding it to your MDX components once:

```js
// src/theme/MDXComponents.js
import MDXComponents from "@theme-original/MDXComponents";
import KenlyQuiz from "@kenly-dev/docusaurus/KenlyQuiz";
export default { ...MDXComponents, KenlyQuiz };
```

```mdx
<KenlyQuiz quiz="kenly/env-and-secrets" />
<KenlyQuiz quiz="kenly/git-essentials" mode="modal" label="Test your Git skills" />
```

Quizzes run only on your workspace's allowed domains. On localhost the widget shows a link to the quiz on kenly.dev instead.
