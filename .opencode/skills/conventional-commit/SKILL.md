---
name: conventional-commit
description: Create git commits following Conventional Commits spec. Use when creating commits, writing commit messages, or when user asks to commit changes. Triggers on "git commit", or commit-related requests.
license: MIT
compatibility: opencode
metadata:
  audience: developers
  workflow: git
  spec: https://www.conventionalcommits.org/en/v1.0.0/
---

## What I Do

- Create properly formatted commit messages following the Conventional Commits specification
- Determine appropriate commit types based on staged changes
- Add scopes when relevant to indicate affected codebase sections
- Format breaking changes correctly with `!` or `BREAKING CHANGE:` footer

## When to Use Me

Use this skill when:
- User asks to create a commit or "commit these changes"
- User wants help writing a commit message
- User asks about commit message format or conventions
- Reviewing staged changes to determine commit type

## Commit Message Format

All commit messages must follow this structure:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

## Types

Use these types based on the change:

| Type | When to Use | SemVer Impact |
|------|-------------|---------------|
| `feat` | New feature | MINOR |
| `fix` | Bug fix | PATCH |
| `docs` | Documentation only | - |
| `style` | Formatting, semicolons, whitespace | - |
| `refactor` | Code change without behavior change | - |
| `perf` | Performance improvement | - |
| `test` | Adding/updating tests | - |
| `build` | Build system, dependencies | - |
| `ci` | CI/CD configuration | - |
| `chore` | Other non-src changes | - |
| `revert` | Reverting a commit | - |

## Scope (Optional)

A scope indicates the section of codebase being changed:

```
feat(api): add user authentication endpoint
fix(ui): resolve button alignment issue
docs(readme): update installation instructions
```

## Breaking Changes

Indicate breaking changes in one of two ways:

**Option 1: `!` after type/scope**
```
feat!: remove deprecated API endpoint
feat(api)!: change response format
```

**Option 2: `BREAKING CHANGE:` footer**
```
feat: add new API version

BREAKING CHANGE: API v1 endpoints removed, migrate to v2
```

## Guidelines

1. **Description**: Imperative mood ("add" not "added"), under 72 chars
2. **Body**: Optional, separated by blank line, provides context
3. **Footers**: Reference issues (`Refs: #123`), reviews (`Reviewed-by:`)

## Examples

```
fix: prevent racing of requests

Introduce a request id and a reference to latest request. Dismiss
incoming responses other than from latest request.

Reviewed-by: Jane Doe
Refs: #123
```

```
feat(lang): add Polish language support
```

```
docs: correct spelling of CHANGELOG
```

```
refactor(auth)!: simplify token validation

BREAKING CHANGE: Token format changed from JWT to opaque token
```

## Workflow

1. Review staged changes via `git diff --staged`
2. Determine type based on nature of changes
3. Identify scope if applicable (module/component)
4. Write concise description in imperative mood
5. Add body for additional context
6. Add footers for breaking changes or issue references
