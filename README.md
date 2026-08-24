# Lisa's Dungeon Vellum

**Version:** 2.0.2
**Compatibility:** Foundry VTT v13 – v14
**System:** System agnostic (Shadowdark / Cairn optimized)
**Contributor:** Lisa's Dungeon
**GitHub:** [github.com/lisasdungeon](https://github.com/lisasdungeon)
**Discord:** MystryssLysa
**Email:** Lisasdungeon@gmail.com

---

## Screenshots

![Lisa's Dungeon Vellum Sheet](RNK%20Vellum%20Sheet.jpeg)

![Lisa's Dungeon Vellum GM Hub Settings](RNK%20Vellum%20GM%20Hub%20Settings.jpeg)

---

## Overview

Lisa's Dungeon Vellum is a system-agnostic character sheet module for Foundry VTT built around a
Shadowdark / Cairn aesthetic. Parchment tones, dark ink borders, and a clean layout keep
everything a player needs on one screen — no tabs, no clutter.

---

## Features

- **Parchment aesthetic** — aged parchment tones, dark ink, stark borders matching Shadowdark and Cairn visual style
- **Shield AC** — Armor Class rendered inside an SVG shield icon
- **Blessing tokens** — Toggleable circles (spent / restored) used as Luck Tokens or similar per-session resources; count is set per-player by the GM
- **Full stat block** — STR / DEX / CON / INT / WIS / CHA with score, modifier, and rollable dice buttons
- **Attacks & Abilities** — the equipped weapon, plus spells and abilities, listed for quick rolls (weapons also remain rollable in inventory)
- **Background panel** — **Talents**, **Traits**, **Knowledge**, and **Phobia** (always shown, drag-to-reorder item lists)
- **GP and Charm slot** — Gold with current/max pair and a dedicated single charm item slot
- **Numbered inventory** — Cairn-style slots `1 … N` where N is based on STR (minimum 10); empty slots stay visible; multi-slot items (chainmail, etc.) span consecutive lines; drop items onto a slot number to place them
- **Container items** — Shadowdark backpacks/sacks/etc. auto-detect as containers; **click** the name to open a sub-inventory with editable capacity. Drag items out to move them into the character inventory (no duplicate).
- **Notepad items** — **Click** a Notepad name to open the note editor; notes auto-save as you type
- **Image items** — **Click** an Image to open a window showing the linked picture (maps, handouts, sketches); choose a file, upload, or paste a URL
- **Equip** — one weapon, one armor, and one shield at a time; the equipped weapon appears under Attacks & Abilities
- **Item edit** — click an item or spell name to open the game system's native sheet (right-click → **Vellum Settings** for Vellum type/category)
- **Dual portrait slots** — Square character portrait (128×128) and Animal Deity portrait, both clickable to browse for an image
- **Token glow** — Per-actor PIXI glow effect on canvas tokens, toggled from the sheet header or GM Hub
- **GM Hub** — Scene control button opens a per-actor panel where the GM can set glow color, blur, spread, blessing token color, blessing token count (1 / 2 / 3 per player), and toggle token glow independently for each actor

---

## Installation

Drop the `ld-vellum` folder into your Foundry `Data/modules/` directory and enable it in
the module manager, or install via manifest URL.

---

## Using the Sheet

1. Open any Actor.
2. Click the sheet selector at the top of the actor window.
3. Choose **Lisa's Dungeon Vellum**.

---

## Item Types

Set an item's **Item Type** in the Vellum item sheet header:

| Type | Behavior |
|---|---|
| Standard | Normal inventory entry |
| Container | Double-click opens a sub-inventory window |
| Notepad | Double-click opens a dedicated note editor |
| Image | Double-click opens a window showing the linked image |

Items dropped from the sidebar are auto-categorized by system type and name.

---

## Blessing Tokens

The circle buttons near the top of the sheet represent Blessing tokens — mechanically
similar to Luck Tokens in Shadowdark. Click to spend (darken) or restore (glow). The GM
sets each player's token count (1, 2, or 3) independently from the GM Hub.

---

## GM Hub

Click the feather icon in the scene controls (GM only) to open the GM Hub. Each actor
using the Vellum sheet gets a collapsible card with:

- **Portrait Glow** — color, blur radius, spread
- **Blessing Tokens** — token color, token count (1 / 2 / 3)
- **Token Glow** — enable / disable the canvas PIXI glow for that actor's tokens

Settings are stored as actor flags and take effect immediately on open sheets and tokens.

---

## License

MIT — see [LICENSE](LICENSE).
