---
name: "Meridian Feedback"
description: "A calm, trustworthy, mobile-first design system for local business customer experience and review collection."
---

## Overview

Meridian Feedback is designed for real customers visiting gyms, restaurants, salons, and local studios who scan a QR code or tap an NFC tag to leave feedback. The interface prioritizes clarity, honesty, and speed: no marketing buzzwords, no decorative badges, no visual noise, and equal welcome for both public Google reviews and private feedback.

The visual language is **Minimalist & Modern SaaS**: a neutral off-white canvas, crisp white surfaces separated by hairline borders rather than heavy shadows, dark charcoal typography, and a single restrained deep slate-teal accent.

## Colors

The palette pairs a neutral cool-stone background (`#F8FAF9`) and pure white cards (`#FFFFFF`) with dark charcoal text (`#191C1C`) and a single restrained slate-teal primary accent (`#003A3E` / `#0F5257`). Warm amber (`#D97706`) is reserved strictly for star rating icons, and semantic green (`#0F766E`) is used only for confirmation states such as clipboard copy success.

- **Primary:** Deep slate-teal for primary actions, selected states, and focus rings.
- **Surfaces:** Neutral off-white page ground with crisp white and soft stone surface tiers.
- **Borders:** Subtle 1px hairline outlines (`outline-variant`) for structural separation without heavy shadows.

```yaml
colors:
  star: "#C8A24E"
  star-empty: "#D8D1C2"
  star-container: "#FBF4E1"
  gold: "#C8A24E"
  gold-soft: "#F7EED7"
  success: "#14533D"
  on-success: "#FFFFFF"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  light:
    primary: "#123C33"
    on-primary: "#FFFFFF"
    primary-container: "#1B5246"
    on-primary-container: "#FFFFFF"
    secondary: "#574B36"
    on-secondary: "#FFFFFF"
    secondary-container: "#F7EED7"
    on-secondary-container: "#3B2F18"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FAF6EE"
    on-background: "#1B1D1A"
    surface: "#FAF6EE"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F7F2E7"
    surface-container: "#EFE8D8"
    surface-container-high: "#E6DEC9"
    on-surface: "#1B1D1A"
    on-surface-variant: "#54524B"
    outline: "#7D786C"
    outline-variant: "#E4DCCB"
  dark:
    primary: "#96D0D6"
    on-primary: "#00363A"
    primary-container: "#0F5257"
    on-primary-container: "#89C4C9"
    secondary: "#B4CBCD"
    on-secondary: "#1F3436"
    secondary-container: "#384D4F"
    on-secondary-container: "#A6BDBF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#111414"
    on-background: "#E1E3E3"
    surface: "#111414"
    surface-container-lowest: "#0C0F0F"
    surface-container-low: "#191C1C"
    surface-container: "#1D2020"
    surface-container-high: "#282A2B"
    on-surface: "#E1E3E3"
    on-surface-variant: "#BFC8C9"
    outline: "#899293"
    outline-variant: "#404849"
```

## Typography

**Manrope** is used throughout the entire interface for a crisp, modern, world-class SaaS aesthetic. ExtraBold (`800`) anchors the business name and primary page heading with tight tracking; Bold (`700`) leads section headings and primary buttons; SemiBold (`600`) keeps review option labels scannable; and Regular (`400`) / Medium (`500`) support body copy, supporting helper text, and subtle footer labels.

```yaml
typography:
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 42px
    letterSpacing: -0.7px
  headline-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 700
    lineHeight: 28px
    letterSpacing: -0.3px
  title-md:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.2px
  body-lg:
    fontFamily: "Manrope"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 21px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  label-md:
    fontFamily: "Manrope"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Manrope"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0.1px
```

## Layout & Spacing

Mobile-first single column on narrow viewports (`390px`), expanding to a balanced two-column grid (`max-width: 1024px`) on desktop (`1280px+`) so the entire feedback flow sits comfortably above the fold without wasted margins or an overly narrow card. Built on a strict 4px/8px spacing scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Soft ambient shadows (`shadow-sm` / `shadow-md`) paired with warm cream and crisp white surfaces and fine hairline borders (`outline-variant`), plus champagne-gold (`gold`) borders on selected states.

## Shapes

Soft, boutique corner radii: `20px` (`lg`) for cards and option tiles, `12px` (`DEFAULT` / `md`) for buttons and inputs, and `8px` (`sm`) for compact badges.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 20px
  full: 9999px
```

## Motion & Micro-interaction

Fast, understated state transitions (`120ms` ease-out) for star hover, highlight selection, and copy-to-clipboard confirmation. No looping animations or decorative motion.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, concise, and respectful of the customer's time.
- **Capitalisation:** Sentence case for headings, buttons, and highlight chips.
- **No buzzwords or clutter:** Never include "Powered by", AI claims, excessive emojis, or redundant instructions.
- **Equal opportunity:** Positive and constructive feedback are treated with equal respect; both Google Review and Private Feedback remain accessible regardless of star rating.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
