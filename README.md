# Astrolabe Tools

A local web app for Melvor Idle 2 that reads your own save and tells you what to do next: money per hour for every action, best gear per skill, upgrade and Astrology node order, combat rates, and a planner for any item or level. It also builds the public [Astrolabe Wiki](https://astrolabe-melvor.github.io/).

## Use

**Windows:** download `Astrolabe.exe` from the [latest release](https://github.com/Astrolabe-Melvor/tools/releases/latest) and double-click it. Nothing to install: it reads the game's data and your save itself, keeps what it needs in `astrolabe-data\` next to itself, and opens in your browser. The exe isn't signed, so Windows may say it protected your PC: **More info** > **Run anyway**. Rather not run an exe? The release's `AstrolabeTools-<date>.zip` is the same tools as scripts with Node included: unzip it anywhere and double-click `Start-MI2-Tools.cmd`.

**From this repository** (or on Linux and Steam Deck, from the zip): needs [Node.js](https://nodejs.org/) 20 or newer and the game installed.

1. `Extract-Game-Data.cmd` copies the game's data out of the game (run again after game updates; the app also does it on start when the game updated).
2. `Dump-Game-Assets.cmd` then `node unpack-assets.js` extract the game's images (optional, for icons).
3. `Start-MI2-Tools.cmd` starts the app and opens it in your browser.

On Linux and Steam Deck, run the `.sh` versions instead (`sh Start-MI2-Tools.sh`). They work with the native game, Proton and Flatpak Steam. Fedora: `sudo dnf install nodejs`. Steam Deck: put the Linux `node` program from nodejs.org next to the scripts, or install Node in Desktop Mode. If the game or save isn't found, set `MI2_GAME_DIR` to the game folder or `MI2_USER_DIR` to the folder holding `steam/<id>/saves`.

Nothing is sent anywhere; it reads your save on your own machine: `%APPDATA%\Games By Malcs\Melvor Idle 2` on Windows, `~/.local/share/Games By Malcs/Melvor Idle 2` on Linux (or inside the game's Proton prefix).

`Build-App.cmd` (the single-file `Astrolabe.exe`) is Windows only.

## Sharing the tools

`Package.cmd` builds `dist\AstrolabeTools-<date>.zip` with a copy of `node.exe` inside, so people can unzip and run `Start-MI2-Tools.cmd` without installing Node. `Release.cmd` builds that zip and `Astrolabe.exe` and uploads both to a GitHub release named for the date (needs the [gh CLI](https://cli.github.com), logged in), with `RELEASE-NOTES.md` as the release text.

## With the Course mod

While the tools run, the in-game Course planner reads `http://127.0.0.1:5320/api/plan`: the same action rates as the wiki, but with your gear, upgrades and mastery. Without the tools it uses the wiki's `plan.json`. Course works out your rates for Smithing, Crafting, Fletching, Runecrafting, Beastcrafting, Cooking, Herblore, Firemaking, Woodcutting, Mining, Fishing, Thieving, Agility, Hunting and Astrology from the game itself (the gathering skills since Course 0.16.5), so the tools add your own rates for the other skills.

## Publishing the wiki

`Publish-Wiki.cmd` builds the static wiki into a clone of `astrolabe-melvor.github.io` next to this folder and pushes it.

Visitors can load their own save on the wiki's Your save page: `lib/brotli.js` decompresses it and `lib/savecore.js` (the same parser the tools use) reads it, both in the browser, so the save never leaves their machine.

The wiki has a combat calculator (`lib/combat.js`, the same formulas as the tools, run in the browser), gear compare, an Astrology map, hover cards and stat search. Each publish compares the new game data against the last published `wiki.json` and adds an entry to `changes.json`, shown on the wiki's Game changes page.

## Support

Astrolabe is free. If it saves you time and you want to chip in, you can tip on [Ko-fi](https://ko-fi.com/elo). Bug reports and Nexus endorsements help too.

## License

MIT. Not affiliated with Games by Malcs or Jagex. No game files are included.

`Build-App.cmd` makes `dist\Astrolabe.exe`, the tools as a single file to double-click (no Node install needed). It keeps the game data and icons in `astrolabe-data\` next to itself and copies the icons from your game on first start.

The tools also have Bank cleanup (what's safe to sell, sent to Course as sell steps), Goals (progress and an ETA at your recent pace) and History (charts from Logbook's half-hourly records).
