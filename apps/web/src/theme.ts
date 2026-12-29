import { createSystem, defaultConfig, defineConfig } from '@chakra-ui/react';

// Chakra's default input border is too faint on the white cards these forms sit on.
const outlineBorder = { borderColor: 'border.emphasized' };

const config = defineConfig({
  theme: {
    recipes: {
      input: { variants: { variant: { outline: outlineBorder } } },
      textarea: { variants: { variant: { outline: outlineBorder } } },
    },
  },
});

export const system = createSystem(defaultConfig, config);
