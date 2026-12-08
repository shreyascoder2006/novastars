# Design

## Principles

1. **One idea per screen.** A number, what it means, one thing to do.
2. **Plain words.** "Power is costly now", not "peak tariff window active".
3. **Show the real thing.** A factory, not a diagram of one.
4. **Say what is simulated.** Feature pages have a "What is real here" panel.
5. **Ask before acting.** Automation can always be stopped.

## Colour

One colour per kind of energy, the same on every page.

| Token | Colour | Means |
|---|---|---|
| Aurora | `#3ee6b0` | Clean energy, main actions |
| Solar | `#f5b942` | Sun, money |
| Battery | `#5ab8ff` | Storage, Scope 2 |
| Grid | `#9b8cff` | Grid power |
| Carbon | `#ff7a5c` | Emissions, warnings |

Colour never carries meaning alone; there is always a label or icon. Tokens live in `apps/web/app/globals.css`.

## The landing page

One continuous camera shot through a factory's day, because that is the product's argument: power is cheap at noon, machines wear out in the afternoon, and the grid fails at night. Then you choose a role and step inside.

## Accessibility

* Keyboard and screen-reader labels on controls.
* Reduced-motion setting respected in the main 3D scenes.
* Large touch targets and a bottom menu on phones.
* English, Hindi and Gujarati on Today and the cluster pages. The translations still need a native speaker's check.
