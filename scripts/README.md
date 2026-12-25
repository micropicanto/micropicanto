# Profile graphics

[Refresh profile](https://github.com/micropicanto/micropicanto/actions/workflows/profile.yml) runs every six hours at approximately 00:17, 06:17, 12:17 and 18:17 IST. It also runs when the generator changes or you select **Run workflow** on main. Project activity appears on the next successful refresh.

The workflow reads public GitHub data and commits only changed graphics and their snapshot to the profile repository. Its bot commits are excluded from the author totals. It uses GitHub’s built-in token and needs no personal access token.

## Manual builds

Use Node.js 20 or newer from the repository root. The renderer has no package dependencies.

- `node scripts/render.mjs` rebuilds both banner and activity layouts offline from the stored snapshot.
- `node scripts/render.mjs --refresh` reads public GitHub data, updates the snapshot and rebuilds the four SVGs. Review the changes and commit them to the profile repository to publish a new snapshot. The script never pushes changes.

Edit the profile fields in `scripts/render.mjs` and the monospaced drawing in `scripts/portrait.txt`. The README switches to stacked layouts on smaller screens. The cursor honors reduced-motion preferences.

## Counting rules

The snapshot covers public, non-fork repositories owned by micropicanto. Repository and star counts include the profile repository. Commit totals count distinct commits attributed to micropicanto on default branches, by author date in India Standard Time. An active day has at least one such commit. The calendar starts on the Monday seven weeks before the current week. These figures can differ from GitHub’s contribution graph, which can also count issues, reviews and pull requests.

The language chart measures file sizes for recognized source extensions in the project repositories. It groups JSX with JavaScript and TSX with TypeScript. It skips the profile repository, common build and dependency folders, and minified CSS and JavaScript. It measures the code in the repositories, including collaborators’ work. The skills list is independent of these percentages.

## Artwork

The portrait is an original ASCII drawing based on a generated hooded skull. The technology marks in `icons.svg` are from [Devicon](https://github.com/devicons/devicon) with contrast adjustments for a dark background. The MIT license is embedded in the icon sheet and both generated activity graphics. Product names and logos belong to their respective owners.
