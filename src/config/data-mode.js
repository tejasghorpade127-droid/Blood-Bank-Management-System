export const seedDataMode =
  import.meta.env.VITE_ENABLE_SEED_DATA === true || import.meta.env.VITE_SEED_DATA === true;

export const seedAdminCredentials = {
  username: import.meta.env.VITE_DEMO_ADMIN_USERNAME || "TT1",
  password: "lifeline-demo",
};
