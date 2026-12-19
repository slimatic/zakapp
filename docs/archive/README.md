# Archive

Superseded documents are **not** kept in this tree. Their content stays in git history, and
what shipped is summarised in `CHANGELOG.md`.

The old `superseded/` collection (phase plans, design contracts, migration guides and test
notes) was removed so the repository carries only current documentation. The policy in
`docs/README.md` is the reference: a document that is replaced is deleted, not archived.

## Need an old document?

Use git history or an old tag:

```sh
git log --all -- docs/archive
git show v1.3.3:docs/archive/superseded/plans/v1-design-overhaul-DESIGN.md
```

Numbers and version references in an old document describe the day it was written, never
the current state.
