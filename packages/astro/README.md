# @kenly-dev/astro

Kenly quizzes in Astro and Starlight.

```bash
npm i @kenly-dev/astro
```

```js
// astro.config.mjs
import kenly from "@kenly-dev/astro";
export default defineConfig({
  integrations: [
    starlight({ /* … */ }),
    kenly({ host: "your-workspace", nudge: { quiz: "kenly/env-and-secrets", paths: ["/"] } }),
  ],
});
```

In `.mdx` or `.astro` pages:

```mdx
import KenlyQuiz from "@kenly-dev/astro/KenlyQuiz.astro";

<KenlyQuiz quiz="kenly/env-and-secrets" />
<KenlyQuiz quiz="kenly/docker" mode="modal" label="Test your Docker skills" />
```

Quizzes run only on your workspace's allowed domains.
