# @kenly-dev/react

Kenly quizzes in React 18 and 19, Next.js App Router included. The component loads the widget itself.

```bash
npm i @kenly-dev/react
```

```tsx
import { KenlyQuiz } from "@kenly-dev/react";

<KenlyQuiz quiz="kenly/env-and-secrets" host="your-workspace" />
<KenlyQuiz quiz="kenly/env-and-secrets" host="your-workspace" mode="nudge" delay={5} />
```

`onStart`, `onComplete`, `onCtaClick` and `onBadge` need a client component (`"use client"`) in Next.js, because functions can't be passed from a server component.

Quizzes run only on your workspace's allowed domains.
