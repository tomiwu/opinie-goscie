export function warnMissingDashboardToken(dashboardToken: string | undefined): void {
  if (dashboardToken !== undefined) return;
  process.stderr.write(
    "Warning: DASHBOARD_TOKEN is not set. Dashboard routes are open until login ships (O1).\n",
  );
}
