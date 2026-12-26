import { createTheme } from "@mantine/core";

export const theme = createTheme({
  colors: {
    petrol: [
      "#e6f8ff",
      "#cdecf4",
      "#a3d5e0",
      "#6fb8c8",
      "#3a98ac",
      "#0e6275",
      "#083d4a",
      "#06333e",
      "#052a34",
      "#031d24",
    ],
    orange: [
      "#fff1e8",
      "#ffe0cc",
      "#ffc79f",
      "#ffae70",
      "#ff9a45",
      "#f58326",
      "#e56a0c",
      "#bf5606",
      "#994300",
      "#743200",
    ],
  },
  primaryColor: "petrol",
  primaryShade: { light: 6, dark: 5 },
  black: "#0b1f3a",
  autoContrast: true,
  luminanceThreshold: 0.25,
  fontFamily: '"Instrument Sans Variable", sans-serif',
  headings: { fontFamily: '"Red Hat Text Variable", sans-serif', fontWeight: "700" },
  radius: { xs: "4px", sm: "8px", md: "12px", lg: "16px", xl: "20px" },
  defaultRadius: "md",
  components: {
    Card: { defaultProps: { radius: "lg", padding: "lg", shadow: "sm", withBorder: true } },
  },
});
