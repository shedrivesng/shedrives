# SheDrives

Monorepo for the SheDrives women-only ride-hailing platform.

## Layout

```
shedrives/
├── apps/
│   ├── rider/      # Rider app (approved)        — bundle id ng.shedrives.rider
│   └── driver/     # Driver app (in progress)    — bundle id ng.shedrives.driver
└── packages/
    └── ui/         # @shedrives/ui — shared theme + components used by both apps
```

Both apps are Expo (SDK 54) + expo-router. They share the design system in
`packages/ui` so colors, fonts, and primitives stay identical across rider and
driver.

## Running an app

From the repo root:

```bash
npm run rider     # start the rider app
npm run driver    # start the driver app
```

Or from inside an app folder: `cd apps/driver && npx expo start`.

## Shared UI

Import shared tokens/components by package path, e.g.:

```ts
import { Colors, Fonts } from '@shedrives/ui/constants/theme';
import { PrimaryButton } from '@shedrives/ui/components/ui/primary-button';
```

Editing a file in `packages/ui` updates both apps — it's the single source of
truth for the design system.
