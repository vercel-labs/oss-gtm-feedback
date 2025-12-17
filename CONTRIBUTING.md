# Contributing to GTM Feedback

We deeply appreciate your interest in contributing to GTM Feedback! Whether you're reporting bugs, suggesting features, improving documentation, or writing code, your contributions help make this project better.

Before submitting a contribution, please check the [Linear backlog](https://linear.app/vercel/project/gtm-feedback-ce001fb2bfcb/issues) and existing [pull requests](../../pulls) to avoid duplicates.

## Ways to Contribute

### Reporting Bugs

If you've found a bug, please help us by:

1. **Checking the [Linear backlog](https://linear.app/vercel/project/gtm-feedback-ce001fb2bfcb/issues)** to see if it's already been reported
2. **Creating a new issue in Linear** with:
   - Clear title describing the bug
   - Steps to reproduce
   - Expected vs. actual behavior
   - Environment details (browser, OS, Node version)
   - Screenshots or error messages if applicable

### Requesting Features

Have an idea for an enhancement?

1. **Check the [Linear backlog](https://linear.app/vercel/project/gtm-feedback-ce001fb2bfcb/issues)** to see if it's already planned
2. **Share your idea in [#gtm-feedback](https://vercel.slack.com/archives/C094FVBAVLH)** on Slack describing:
   - The problem you're trying to solve
   - Your proposed solution
   - How this benefits users

The team will review and create Linear issues as needed.

### Improving Documentation

Found a typo or unclear documentation? Documentation improvements are always welcome! You can edit files directly through GitHub's web interface for small changes.

### Contributing Code

Ready to write code? Continue reading below for setup and development guidelines.

## Prerequisites

Before you begin, ensure you have:

- **Node.js 20+** installed
- **pnpm 10.0.0** (required, other package managers are not supported)
- **Vercel CLI** installed (`npm i -g vercel`)

## Getting Started

1. **Clone the repository**

   ```bash
   git clone https://github.com/vercel/feedback.git
   cd feedback
   ```

2. **Install dependencies**

   ```bash
   pnpm install
   ```

3. **Link to Vercel project and pull environment variables**

   ```bash
   vc link --repo
   vc env pull --cwd apps/www
   ```

   This will pull all environment variables including database credentials from the Vercel project.

4. **Run the development server**

   ```bash
   pnpm dev
   ```

   The `www` app will be available at `http://localhost:3000`.

## Development Workflow

### Making Changes

1. Create a new branch from `main`:
   ```bash
   git checkout -b my-feature
   ```

2. Make your high quality changes

3. Test your changes locally:
   ```bash
   pnpm lint
   pnpm build
   ```

4. Commit your changes with a descriptive message:
   ```bash
   git commit -m "fix: dark mode logo background issue"
   ```

### Commit Convention

We follow conventional commits for clear git history:

- `feat:` - new feature
- `fix:` - bug fix
- `docs:` - documentation changes
- `refactor:` - code refactoring
- `test:` - adding or updating tests
- `chore:` - maintenance tasks

### Testing Your Changes

Before submitting a pull request:

1. **Run build:**
   ```bash
   pnpm build
   ```

2. **Run dev:**
   - Start dev server: `pnpm dev`
   - Manually test your changes
   - Check both light and dark modes
   - Test responsive behavior on different screen sizes

3. **Check for console errors** in browser DevTools

Husky pre-commit hooks will automatically format your code.

## Pull Request Process

1. **Before opening a PR:**
   - Ensure all tests pass: `pnpm build`
   - Ensure linting passes: `pnpm lint`
   - Test your changes locally

2. **PR Title:** Follow conventional commit format
   ```
   fix: resolve avatar background in dark mode
   feat: add user analytics dashboard
   ```

3. **PR Description:** Include:
   - Summary of changes
   - Screenshots (for UI changes)
   - Related issues
   - Testing steps

## Project Structure

```
feedback/
├── apps/
│   ├── www/              # Next.js application
│   └── slack-app/        # Slack integration
├── packages/
│   └── ai/              # AI utilities
└── ...
```

## Questions?

If you have questions about contributing:

- Check the [Linear backlog](https://linear.app/vercel/project/gtm-feedback-ce001fb2bfcb/issues) for planned work and feature requests
- Check existing [pull requests](../../pulls) first
- Review the [project documentation](./apps/www/CLAUDE.md) for architectural details
- Join the discussion in [#gtm-feedback](https://vercel.slack.com/archives/C094FVBAVLH) on Slack

---

Thank you for contributing to making GTM Feedback better! 🚀
