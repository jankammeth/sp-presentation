# Contact-based optimization for collision-free motion planning

A 29-slide ETH Zurich semester project talk by Jan Kamm. The opening flight
takes a grid of drones into a double helix. Later slides show how a pair of
robots can avoid a collision and how the same idea extends to a fleet.

[Reveal.js](https://revealjs.com/) handles slides and keyboard shortcuts.
TypeScript draws the animations on Canvas. A custom presenter window mirrors
the audience view and adds notes, a timer, and a slide picker.

## Run locally

Install [Node.js](https://nodejs.org/) 22.12 or newer with npm. Clone the
repository or download and extract the ZIP. Open a terminal in the folder
containing this README and `package.json`, then run these commands.

```sh
npm ci
npm start
```

Open **[http://127.0.0.1:4173/](http://127.0.0.1:4173/)** in a desktop browser.
The cover animation starts automatically. Keep the terminal open and press
**Ctrl+C** there to stop the server. On later visits, just run `npm start`.

The initial install downloads the dependencies. After that, building and
presenting work offline. The repository includes the recorded trajectories,
equation outlines, and media. You don't need Python, LaTeX, a solver, or
another repository.

## Try the controls

| Action | Shortcut |
| --- | --- |
| Advance a step or finish the current animation | Click, Space, or → |
| Go back a step | Right-click or ← |
| Jump to a slide | Type its number, then Enter |
| Open presenter view | S in the audience window |
| Show the slide picker | G in presenter view, outside a text field |
| Toggle fullscreen | F in the audience window |
| Blank or restore the audience screen | B |

For a quick demo, type **26** and press **Enter**. Click once to reveal
the drones and obstacle spheres. Click again to fly through the buildings.
Press **S** to follow along from the presenter's perspective. Allow pop-ups
for the local page if the second window doesn't open.

![Drones flying around seven buildings with synchronized velocity and acceleration plots on slide 26](flight.png)

The slides have built-in speaker notes. Edits made through the local server
are saved to `web/presenter-notes.json`, which Git ignores. The browser also
caches drafts. Use a separate browser profile if you want a fresh set of notes.

## Make a change

Start with [the cover](web/src/title-content.mjs). Change the text inside
`<h1>`, save it, then run `npm run build` in a second terminal and refresh
the browser. The server reads the rebuilt HTML on each request.

| What to explore | Where to look |
| --- | --- |
| Slide order and HTML | [web/semester.mjs](web/semester.mjs) |
| Keyboard navigation and animation cues | [web/src/template.ts](web/src/template.ts) |
| The cover flight | [Model](web/src/title-model.ts), [playback clock](web/src/title-playback.ts), [Canvas renderer](web/src/title-renderer.ts) |
| Presenter window and note saving | [Presenter](web/src/presenter.ts), [local server](web/serve.mjs) |
| Colors, sizes, and timing | [Theme snapshot](web/generated/theme.json) and [CSS variables](web/slide-styles.mjs) |
| Build and media loading | [web/build.mjs](web/build.mjs) and [slide inputs](assets/slide-inputs.json) |

The model evaluates saved cubic paths. The playback clock controls when to
move or pause, and the renderer draws the corresponding frame. To experiment
with the speed of the cover flight, look at how
[title-animation.ts](web/src/title-animation.ts) creates the playback clock.

The build uses pre-rendered LaTeX outlines in `assets/equations.json`. Each is
keyed by its exact TeX expression. Changing equation text requires a matching
outline. Ordinary text, CSS, and animation edits can be rebuilt directly.

## Other commands

- `npm run build` writes a standalone file at `output/reveal-template/Opening.html`.
  You can open that file directly. In file mode, note edits stay in the browser.
- `npm run serve` serves the most recent build without rebuilding.
- `npm test` checks the archived data, cover playback, and presenter controls.
- If port 4173 is busy, set `PRESENTATION_PORT` before starting. For example,
  on macOS or Linux use `PRESENTATION_PORT=4174 npm start`. In PowerShell,
  run `$env:PRESENTATION_PORT = "4174"` and then `npm start`. Open the URL
  printed in the terminal.

The source snapshot includes third-party [license notices](licenses/) and
[SHA-256 checksums](snapshot-sha256.json) for the bundled assets. System
fonts can vary across operating systems. The slides use local fallbacks.
