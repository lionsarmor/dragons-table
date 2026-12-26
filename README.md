# The Dragon’s Table

[Play the demo](https://lionsarmor.github.io/dragons-table/)

Prepare a session of **The Bleeding Spire**. Select a portrait to adjust hit points, resume the campaign to start a tower encounter, or open the spellbook to search and compare 319 spells from the 2014 rules.

Change **Theme** on the dashboard or use the palette in a tool. The same party and campaign travel between all three worlds.

| Modern | Retro | Dark fantasy |
| --- | --- | --- |
| ![Moonlit castle](assets/modern.webp) | ![Dragon's dungeon](assets/retro.webp) | ![Blood moon over the spire](assets/ledger.webp) |
| The Dragon’s Table | Adventurer’s Compendium | Boneborne Ledger |

## [Open the illustrated spellbook](https://lionsarmor.github.io/dragons-table/#spells)

Filter by name, level, school and class. Use the bookmark on a card to save it in this browser, or **Draw a spell** to pick one from the current results. Open a card and click a dice expression in the rules text to roll just those dice. Select **Compare** and then another spell to read them together.

The demo uses 760 original illustrations across 38 image sheets. The first 240 spells have one version in each style. The next 20 share the gothic illustrations with Modern, and the last 59 reuse related art. Every spell has its own rules text. Artwork loads as you browse.

## [Manage your party](https://lionsarmor.github.io/dragons-table/#party)

Create a character, give them a name or roll for one, and set class, level, ancestry, background, health, armor, initiative and notes. Optional ability scores show their modifiers. For new characters, Dexterity suggests an initiative bonus until you enter a custom bonus. HP and armor class are entered manually.

Choose an illustrated portrait, initials, or a JPG, PNG or WebP image up to 10 MB and 32 megapixels. Drag or adjust the crop before saving. Only a 320-pixel square copy is stored in this browser. To change the crop later, select the original file again. Custom images never go to GitHub.

**Remove** moves a character to reserves. Use **Add** to return them to play, or the trash button to delete them permanently.

## [Play the tower encounter](https://lionsarmor.github.io/dragons-table/#initiative)

Initiative rolls a d20 for each combatant and adds their bonus. The highest total goes first. The animated die shows the first combatant’s roll. **Next turn** passes the spotlight, and **Next round** starts another pass through the same order. Select a hero’s HP to adjust it on their sheet.

The current turn and round are saved in this browser. Editing the party keeps existing rolls and rolls for new members. **Reroll initiative** asks before restarting at round 1. Turn effects follow your device’s reduced-motion setting.

## [Quick roll](https://lionsarmor.github.io/dragons-table/#dice)

Choose a die and click the tray, press **Roll**, or use Space. Click again while rolling to skip the animation. The d100 uses a pair of percentile dice, so 00 and 0 together mean 100. The viewer keeps the latest five rolls. The speaker button enables sound, and the system’s reduced-motion setting gives instant results.

The trays use three illustrated backgrounds, with rotating 3D polyhedra rendered in Canvas. A roll is committed once before the animation, so changing themes, closing the tray or skipping the reveal preserves the outcome.

## Try it locally

Open `index.html` in Brave, or run `python3 -m http.server 7134 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:7134/). All assets and data are bundled. No install or build step is needed.

The demo starts with an editable sample party and a preset encounter. Health, initiative, prep, notes, recent rolls and the chosen theme are stored in this browser. Local and hosted copies have separate storage. There are no accounts, cloud saves, multiplayer features or connections to a production service.

## Credits

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Selected spell fields are bundled from the English 2014 [5e-bits database](https://github.com/5e-bits/5e-database) under its [MIT license](assets/database-license.txt). [Dragon head](https://game-icons.net/1x1/lorc/dragon-head.html) by Lorc is recolored with background removed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Other icons are from [Lucide](assets/lucide-license.txt). Fonts are distributed under the SIL Open Font License with individual notices in `assets/`. The campaign scenery, character portraits and tool illustrations were generated for the demo.
