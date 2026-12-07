// Backward-compatible entry point for the full-stack development server.
process.argv=[process.execPath,process.argv[1],'dev',...process.argv.slice(2)];
await import('./scripts/run-framework.mjs');
