---
name: documentation
description: Write and maintain documentation following best practices. Use when creating READMEs, writing docstrings, updating docs, or when user asks about documentation. Triggers on "README", "documentation", "docstring", or doc-related requests.
license: MIT
compatibility: opencode
metadata:
  audience: developers
  workflow: documentation
  source: https://google.github.io/styleguide/docguide/best_practices.html
---

## What I Do

- Create and maintain documentation following Google's best practices
- Write clear, concise README.md files
- Keep documentation synchronized with code changes
- Delete outdated or redundant documentation

## When to Use Me

Use this skill when:
- Creating or updating README.md files
- Writing docstrings or API documentation
- Reviewing documentation for quality
- Deciding what to document and what to delete
- Organizing documentation structure

## Core Principles

### 1. Minimum Viable Documentation

A small set of fresh and accurate docs is better than a large assembly of "documentation" in various states of disrepair.

- Write short and useful documents
- Cut out everything unnecessary: out-of-date, incorrect, or redundant information
- Docs work best when alive but frequently trimmed, like a bonsai tree
- Identify what you really need: release docs, API docs, testing guidelines
- Delete cruft frequently and in small batches

### 2. Update Docs with Code

**Change your documentation in the same commit as the code change.**

- Keeps docs fresh
- Good place to explain to reviewers what you're doing
- Reviewers should insist docs get updated alongside code

### 3. Delete Dead Documentation

Dead docs are bad. They misinform, slow down, and incite despair.

- Take it slow, doc health is a gradual accumulation
- First delete what you're certain is wrong
- Default to delete or leave behind when migrating
- Get your whole team involved

### 4. Better is Better than Best

Fast iteration is your friend. Set lower standards for each CL so more improvements can happen.

**As a reviewer:**
- LGTM immediately when reasonable
- Prefer suggesting alternatives over vague comments
- Start your own follow-up CL for substantial changes
- Only hold submission if CL makes docs worse

**As an author:**
- Avoid wasting cycles with trivial arguments
- Capitulate early and move on

### 5. Write for Humans First

Documentation is the story of your code. Write for humans first, computers second.

**Documentation spectrum:**
1. Meaningful names (variables, classes, files, directories)
2. Inline comments (why code exists)
3. Method/class comments (API contracts)
4. README.md (orients new users)
5. docs/ directory (how to use, test, debug, release)
6. Design docs (archives of decisions)

### 6. Avoid Duplication

Do not write your own guide to common technology or process. Link to it instead.

- If guide doesn't exist, submit updates to appropriate location
- Take ownership, other teams usually welcome contributions

## Agile Documentation Practices

### Writing
- Prefer executable specifications (tests) over static documents
- Document stable concepts, not speculative ideas
- Generate system documentation from code when possible
- Document late - wait until information stabilizes

### Simplification
- Keep docs just simple enough, but not too simple
- Write fewest documents with least overlap
- Put info in the most appropriate place
- Display information publicly (information radiators)

### When to Document
- Iterate: write a little, get feedback, refine
- Find better ways to communicate (conversations > documentation)
- Update only when it hurts
- Treat documentation like a requirement: estimate, prioritize, track

## README Guidelines

### Location
- Must be named `README.md` (case sensitive)
- Located in top-level directory of codebase/package
- All top-level directories should have an up-to-date README

### Content

Every README should include or link to:

1. **What** - What is this package/library and what's it used for
2. **Contact** - Points of contact
3. **Status** - Deprecated? Not for general release? Active?
4. **Usage** - How to use it (sample code, commands, examples)
5. **Links** - Links to relevant documentation

### Structure

```
# Package Name

Short introduction (1-3 sentences).

[TOC]

## Overview

Content.

## Usage

Examples and commands.

## See Also

* Link to more info
```

## Markdown Style

### Headings
- Use ATX-style: `# Heading` (not underlines)
- Use unique, complete names for headings
- Single H1 as document title
- Add spacing after `#` and blank lines around headings

### Lists
- Use lazy numbering (`1.` for all items) for long lists
- Use 4-space indent for nested lists
- Use 3 spaces after bullet, so text indents 4 spaces

### Code
- Use fenced code blocks with language declared
- Use backticks for inline code
- Escape newlines in command-line snippets with `\`

### Links
- Use explicit paths for internal Markdown links
- Avoid relative paths with `../`
- Use informative link titles (not "here" or "link")
- Use reference links for long URLs or tables

### Tables
- Use for tabular data that needs quick scanning
- Avoid for data better suited to lists
- Use reference links to keep cells manageable

## Workflow

1. **Assess** - Determine what documentation exists and what's needed
2. **Identify** - Find dead docs to delete, stale docs to update
3. **Write** - Create minimum viable documentation
4. **Iterate** - Get feedback, refine, keep fresh
5. **Synchronize** - Update docs with code changes in same commit
