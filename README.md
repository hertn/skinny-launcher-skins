<h1 align="center">Skin library for Skinny Launcher</h1>

<p align="center"><b><a href="https://hertn.github.io/skinny-launcher-skins/">Open the library</a></b> · <a href="https://github.com/hertn/skinny-launcher-skins/issues/new?template=add-skin.yml">Add your skin</a> · <a href="https://github.com/hertn/skinny-launcher">Skinny Launcher</a></p>

Skins people made for [Skinny Launcher](https://github.com/hertn/skinny-launcher), an Android TV launcher with real skins.

## Add your skin

1. [Make a skin](https://github.com/hertn/skinny-launcher/blob/main/SKINS.md) and put it in a public GitHub repository of your own, at the top or in a folder.
2. Fill in [Add a skin](../../issues/new?template=add-skin.yml) with the link.
3. A robot answers, usually within a few minutes: the skin is listed, or you read what to fix.

Every night the robot looks at all skins again. A changed skin is checked and updated. If the new version has a mistake, the old one stays. From Skinny Launcher 1.0.1 a TV that got the skin here shows "Update available" in Settings, but only when you raise `version` in `skin.json`. You do not need to fill in the form again. A deleted or private repository is taken out, so that is also how you remove your skin.

## Rules

- Only your own work, or work you may share. Name others in the skin's `credits`.
- No porn, no hate, nothing illegal. [GitHub's rules](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies) apply to everything here.
- At most 25 MB for a skin and 20 skins for an account.

Put a `screenshot.jpg` next to `skin.json` and the library shows that: a real picture of your skin on a TV, 16:9, 960 to 1920 dots wide, at most 1 MB. It is not part of the download. Without it the robot draws the skin with made-up apps.

Keywords are optional. The robot adds some itself, such as list, grid, video or pixel art. To change yours, edit your issue.

Downloads are counted with [GoatCounter](https://www.goatcounter.com), without cookies or personal data.

Something wrong with a skin? [Report it](../../issues/new?template=report.yml).

## Is it safe?

A skin holds settings, pictures, fonts, sounds and videos. There is no code in it, and the launcher runs none. The robot also checks that:

- `skin.json` has only words the launcher knows
- every file it names is there, and really is a picture, font, sound or video, whatever it is called
- all pictures and fonts open

Other files in the repository never reach the download. The download is always the exact version that was checked, even when the repository has changed since. No check is perfect: a file made to attack a bug in Android itself would not be noticed here.

## How it works

`robot/robot.mjs` does the checks, `robot/schema.mjs` knows what a skin may hold, and `.github/workflows/library.yml` runs them. The list is `docs/skins.json`. An account or `account/repository` in `blocked.txt` is taken out at the next look and cannot come back.

To test: `node robot/test.mjs <folder of skinny-launcher>`, with `CHROME` set to a Chrome program.

## License

The library's own code is MIT, see [LICENSE](LICENSE). Each skin belongs to its maker.
